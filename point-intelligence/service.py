"""
Point Crawler Service
~~~~~~~~~~~~~~~~~~~~~
FastAPI service that orchestrates the crawl → embed pipeline,
exposes Prometheus metrics, and provides a remote control API.
"""

import os
import time
import logging
import subprocess
import threading
from datetime import datetime, timezone
from enum import Enum
from typing import List, Optional

import psycopg2
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from prometheus_client import (
    Counter,
    Gauge,
    Histogram,
    generate_latest,
    CONTENT_TYPE_LATEST,
)
from starlette.responses import Response

from embedder import run as run_embedder
from search_api import router as search_router

# ── configuration (all from env) ─────────────────────────────────────────────

DB_DSN = os.getenv("DB_DSN", "postgresql://indexer:indexer@point-intelligence-db:5432/siteindex")
FOLLOW_EXTERNAL = os.getenv("FOLLOW_EXTERNAL", "True")
EXTERNAL_MAX_DEPTH = os.getenv("EXTERNAL_MAX_DEPTH", "1")
CRAWL_LOG_LEVEL = os.getenv("CRAWL_LOG_LEVEL", "INFO")

# ── default sites ─────────────────────────────────────────────────────────────

DEFAULT_SITES = [
    {"name": "DGT",        "url": "https://www.dgterritorio.gov.pt/",                                                "allowed_domain": "dgterritorio.gov.pt"},
    {"name": "SNIG",       "url": "https://snig.dgterritorio.gov.pt/",                                               "allowed_domain": "dgterritorio.gov.pt"},
    {"name": "SNIC",       "url": "https://www.dgterritorio.gov.pt/snic",                                            "allowed_domain": "dgterritorio.gov.pt"},
    {"name": "SNIT",       "url": "https://www.dgterritorio.gov.pt/snit",                                            "allowed_domain": "dgterritorio.gov.pt"},
    {"name": "SMOT",       "url": "https://smos.dgterritorio.gov.pt/",                                               "allowed_domain": "dgterritorio.gov.pt"},
    {"name": "OOTU",       "url": "https://www.dgterritorio.gov.pt/Observatorio",                                    "allowed_domain": "dgterritorio.gov.pt"},
    {"name": "InterGeoPT", "url": "https://ogcapi.dgterritorio.gov.pt/",                                             "allowed_domain": "dgterritorio.gov.pt"},
    {"name": "BNDC",       "url": "https://www.dgterritorio.gov.pt/cartografia/cartografia-topografica/bdnc",        "allowed_domain": "dgterritorio.gov.pt"},
    {"name": "CDD",        "url": "https://cdd.dgterritorio.gov.pt/dgt-fe",                                          "allowed_domain": "dgterritorio.gov.pt"},
]

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(name)s %(levelname)s %(message)s")
logger = logging.getLogger("point-intelligence")

# ── Prometheus metrics ────────────────────────────────────────────────────────

JOB_STATE = Gauge("crawler_job_state", "Job state: 0=idle 1=crawling 2=embedding 3=done -1=failed")
PAGES_TOTAL = Gauge("crawler_pages_total", "Total pages in the database")
PAGES_EMBEDDED = Gauge("crawler_pages_embedded_total", "Pages that have embeddings")
CHUNKS_TOTAL = Gauge("crawler_chunks_total", "Total chunks in the database")
JOB_RUNS = Counter("crawler_job_runs_total", "Completed job runs", ["result"])
JOB_DURATION = Histogram(
    "crawler_job_duration_seconds",
    "Wall-clock duration of a full crawl+embed run",
    buckets=[60, 300, 600, 1800, 3600, 7200, float("inf")],
)
LAST_JOB_START = Gauge("crawler_last_job_start_timestamp", "Epoch of last job start")
LAST_JOB_END = Gauge("crawler_last_job_end_timestamp", "Epoch of last job end")


# ── job state machine ─────────────────────────────────────────────────────────

class Phase(str, Enum):
    IDLE = "idle"
    CRAWLING = "crawling"
    EMBEDDING = "embedding"
    COMPLETED = "completed"
    FAILED = "failed"
    STOPPING = "stopping"


class _JobState:
    """Thread-safe mutable singleton that holds the current run state."""

    def __init__(self):
        self.lock = threading.Lock()
        self.phase: Phase = Phase.IDLE
        self.stop_requested = False
        self.thread: Optional[threading.Thread] = None
        self.error: Optional[str] = None
        self.started_at: Optional[datetime] = None
        self.ended_at: Optional[datetime] = None
        self.pages_embedded_last: int = 0
        self.chunks_created_last: int = 0
        # multi-site progress
        self.current_site: Optional[str] = None
        self.current_site_index: int = 0
        self.total_sites: int = 0
        # DB run tracking
        self.run_id: Optional[int] = None


_state = _JobState()


# ── database run persistence ──────────────────────────────────────────────────

def _db_start_run(run_type: str, total_sites: int) -> Optional[int]:
    """Insert a new indexing_runs row and return its id."""
    try:
        conn = psycopg2.connect(DB_DSN)
        cur = conn.cursor()
        cur.execute(
            """
            INSERT INTO indexing_runs (run_type, status, total_sites)
            VALUES (%s, 'running', %s)
            RETURNING id
            """,
            (run_type, total_sites),
        )
        run_id = cur.fetchone()[0]
        conn.commit()
        cur.close()
        conn.close()
        return run_id
    except Exception:
        logger.exception("Failed to create indexing_run record")
        return None


def _db_update_run(run_id: int, **fields) -> None:
    """Patch an indexing_runs row with arbitrary column=value pairs."""
    if not fields:
        return
    try:
        conn = psycopg2.connect(DB_DSN)
        cur = conn.cursor()
        set_clause = ", ".join(f"{col} = %s" for col in fields)
        cur.execute(
            f"UPDATE indexing_runs SET {set_clause} WHERE id = %s",
            (*fields.values(), run_id),
        )
        conn.commit()
        cur.close()
        conn.close()
    except Exception:
        logger.exception("Failed to update indexing_run record id=%s", run_id)


def _db_load_last_run() -> Optional[dict]:
    """Return the most recent indexing_runs row as a dict, or None."""
    try:
        conn = psycopg2.connect(DB_DSN)
        cur = conn.cursor()
        cur.execute(
            """
            SELECT id, run_type, status, started_at, ended_at,
                   total_sites, current_site, current_site_index,
                   pages_crawled, pages_embedded, chunks_created, error_message
            FROM indexing_runs
            ORDER BY id DESC
            LIMIT 1
            """
        )
        row = cur.fetchone()
        cur.close()
        conn.close()
        if row is None:
            return None
        cols = [
            "id", "run_type", "status", "started_at", "ended_at",
            "total_sites", "current_site", "current_site_index",
            "pages_crawled", "pages_embedded", "chunks_created", "error_message",
        ]
        return dict(zip(cols, row))
    except Exception:
        logger.exception("Failed to load last indexing_run record")
        return None


def _db_start_site_run(run_id: int, site_index: int, site_name: str, site_url: str) -> Optional[int]:
    """Insert a new indexing_run_sites row and return its id."""
    try:
        conn = psycopg2.connect(DB_DSN)
        cur = conn.cursor()
        cur.execute(
            """
            INSERT INTO indexing_run_sites (run_id, site_index, site_name, site_url, status)
            VALUES (%s, %s, %s, %s, 'running')
            RETURNING id
            """,
            (run_id, site_index, site_name, site_url),
        )
        site_run_id = cur.fetchone()[0]
        conn.commit()
        cur.close()
        conn.close()
        return site_run_id
    except Exception:
        logger.exception("Failed to create indexing_run_sites record")
        return None


def _db_update_site_run(site_run_id: int, **fields) -> None:
    """Patch an indexing_run_sites row with arbitrary column=value pairs."""
    if not fields:
        return
    try:
        conn = psycopg2.connect(DB_DSN)
        cur = conn.cursor()
        set_clause = ", ".join(f"{col} = %s" for col in fields)
        cur.execute(
            f"UPDATE indexing_run_sites SET {set_clause} WHERE id = %s",
            (*fields.values(), site_run_id),
        )
        conn.commit()
        cur.close()
        conn.close()
    except Exception:
        logger.exception("Failed to update indexing_run_sites record id=%s", site_run_id)


def _seed_state_from_db() -> None:
    """On startup: load the last run from the DB and restore _state fields.

    If the service restarted while a run was still 'running', mark it as
    'failed' (it can never complete now) and reflect that in _state.
    """
    last = _db_load_last_run()
    if last is None:
        return
    if last["status"] == "running":
        # Service crashed / restarted mid-run — mark it failed in the DB
        _db_update_run(
            last["id"],
            status="failed",
            ended_at=datetime.now(timezone.utc),
            error_message="Service restarted while job was running",
        )
        last["status"] = "failed"
        last["error_message"] = "Service restarted while job was running"
        last["ended_at"] = datetime.now(timezone.utc)

    # Map DB status → Phase
    status_to_phase = {
        "completed": Phase.COMPLETED,
        "failed": Phase.FAILED,
        "stopped": Phase.IDLE,
    }
    _state.phase = status_to_phase.get(last["status"], Phase.IDLE)
    _state.started_at = last["started_at"]
    _state.ended_at = last["ended_at"]
    _state.error = last["error_message"]
    _state.pages_embedded_last = last["pages_embedded"] or 0
    _state.chunks_created_last = last["chunks_created"] or 0
    _state.total_sites = last["total_sites"] or 0
    _state.current_site = last["current_site"]
    _state.current_site_index = last["current_site_index"] or 0


# ── helpers ───────────────────────────────────────────────────────────────────

def _refresh_db_gauges() -> tuple:
    """Query the database, update Prometheus gauges, and return (pages_total, pages_embedded, chunks_total)."""
    try:
        conn = psycopg2.connect(DB_DSN)
        cur = conn.cursor()
        cur.execute("SELECT count(*) FROM pages")
        pages_total = cur.fetchone()[0]
        PAGES_TOTAL.set(pages_total)
        cur.execute("SELECT count(DISTINCT page_id) FROM page_chunks")
        pages_embedded = cur.fetchone()[0]
        PAGES_EMBEDDED.set(pages_embedded)
        cur.execute("SELECT count(*) FROM page_chunks")
        chunks_total = cur.fetchone()[0]
        CHUNKS_TOTAL.set(chunks_total)
        cur.close()
        conn.close()
        return pages_total, pages_embedded, chunks_total
    except Exception:
        logger.exception("Failed to refresh DB gauges")
        return 0, 0, 0


def _run_embed_only():
    """Background thread: embedding only — skips crawl, re-embeds existing crawled pages."""
    s = _state
    start = time.monotonic()
    s.started_at = datetime.now(timezone.utc)
    LAST_JOB_START.set(s.started_at.timestamp())
    s.run_id = _db_start_run("embed_only", 0)

    try:
        with s.lock:
            s.phase = Phase.EMBEDDING
            JOB_STATE.set(2)

        logger.info("Starting re-index (embedding only)")
        pages_done, chunks_done = run_embedder(
            dsn=DB_DSN,
            stop_check=lambda: s.stop_requested,
        )
        s.pages_embedded_last = pages_done
        s.chunks_created_last = chunks_done

        # Use DB totals, not the embedder delta (delta is 0 when pages are already embedded)
        _, pages_embedded_total, chunks_total = _refresh_db_gauges()

        if s.stop_requested:
            with s.lock:
                s.phase = Phase.IDLE
                JOB_STATE.set(0)
            if s.run_id:
                _db_update_run(s.run_id, status="stopped", ended_at=datetime.now(timezone.utc),
                               pages_embedded=pages_embedded_total, chunks_created=chunks_total)
            JOB_RUNS.labels(result="stopped").inc()
            logger.info("Re-index stopped by request")
            return

        with s.lock:
            s.phase = Phase.COMPLETED
            JOB_STATE.set(3)
        if s.run_id:
            _db_update_run(s.run_id, status="completed", ended_at=datetime.now(timezone.utc),
                           pages_embedded=pages_embedded_total, chunks_created=chunks_total)
        JOB_RUNS.labels(result="success").inc()
        logger.info("Re-index completed. pages_embedded=%d chunks=%d", pages_embedded_total, chunks_total)

    except Exception as exc:
        logger.exception("Re-index failed")
        with s.lock:
            s.phase = Phase.FAILED
            s.error = str(exc)
            JOB_STATE.set(-1)
        if s.run_id:
            _db_update_run(s.run_id, status="failed", ended_at=datetime.now(timezone.utc),
                           error_message=str(exc))
        JOB_RUNS.labels(result="failed").inc()

    finally:
        s.ended_at = datetime.now(timezone.utc)
        LAST_JOB_END.set(s.ended_at.timestamp())
        JOB_DURATION.observe(time.monotonic() - start)
        s.stop_requested = False


def _run_pipeline(sites: list, follow_external: str, external_max_depth: str):
    """Background thread: crawl all sites sequentially, then embed."""
    s = _state
    start = time.monotonic()
    s.started_at = datetime.now(timezone.utc)
    LAST_JOB_START.set(s.started_at.timestamp())
    s.run_id = _db_start_run("full", len(sites))

    try:
        # ── phase 1: crawl each site ──────────────────────────────────────
        with s.lock:
            s.phase = Phase.CRAWLING
            JOB_STATE.set(1)

        for idx, site in enumerate(sites):
            if s.stop_requested:
                break

            site_name = site.get("name") or site["url"]
            site_url = site["url"]
            with s.lock:
                s.current_site = site_name
                s.current_site_index = idx

            if s.run_id:
                _db_update_run(s.run_id, current_site=site_name, current_site_index=idx)

            # ── per-site record ───────────────────────────────────────────
            site_run_id = None
            if s.run_id:
                site_run_id = _db_start_site_run(s.run_id, idx, site_name, site_url)

            # snapshot page count before crawling this site
            pages_before = 0
            try:
                conn = psycopg2.connect(DB_DSN)
                cur = conn.cursor()
                cur.execute("SELECT count(*) FROM pages")
                pages_before = cur.fetchone()[0]
                cur.close()
                conn.close()
            except Exception:
                pass

            logger.info(
                "Crawling site %d/%d: %s (%s)",
                idx + 1, len(sites), site.get("name", ""), site_url,
            )

            cmd = [
                "scrapy", "crawl", "site",
                "-a", f"start_url={site_url}",
                "-a", f"allowed_domain={site['allowed_domain']}",
                "-s", f"DB_DSN={DB_DSN}",
                "-s", f"FOLLOW_EXTERNAL={follow_external}",
                "-s", f"EXTERNAL_MAX_DEPTH={external_max_depth}",
                "-s", f"LOG_LEVEL={CRAWL_LOG_LEVEL}",
            ]
            logger.info("Starting crawl: %s", " ".join(cmd))
            proc = subprocess.Popen(cmd, cwd=os.path.dirname(os.path.abspath(__file__)))

            while proc.poll() is None:
                if s.stop_requested:
                    logger.info("Stop requested — terminating crawl process")
                    proc.terminate()
                    try:
                        proc.wait(timeout=15)
                    except subprocess.TimeoutExpired:
                        proc.kill()
                    break
                time.sleep(1)

            if s.stop_requested:
                if site_run_id:
                    _db_update_site_run(site_run_id, status="stopped",
                                        ended_at=datetime.now(timezone.utc))
                with s.lock:
                    s.phase = Phase.IDLE
                    JOB_STATE.set(0)
                if s.run_id:
                    _db_update_run(s.run_id, status="stopped", ended_at=datetime.now(timezone.utc),
                                   current_site=site_name, current_site_index=idx)
                JOB_RUNS.labels(result="stopped").inc()
                return

            if proc.returncode != 0:
                err = f"Scrapy exited with code {proc.returncode} for site {site_name}"
                if site_run_id:
                    _db_update_site_run(site_run_id, status="failed",
                                        ended_at=datetime.now(timezone.utc),
                                        error_message=err)
                raise RuntimeError(err)

            # snapshot page count after crawling and compute delta
            pages_after = 0
            try:
                conn = psycopg2.connect(DB_DSN)
                cur = conn.cursor()
                cur.execute("SELECT count(*) FROM pages")
                pages_after = cur.fetchone()[0]
                cur.close()
                conn.close()
            except Exception:
                pass

            pages_this_site = max(0, pages_after - pages_before)
            if site_run_id:
                _db_update_site_run(site_run_id, status="completed",
                                    ended_at=datetime.now(timezone.utc),
                                    pages_crawled=pages_this_site)
            if s.run_id:
                _db_update_run(s.run_id, pages_crawled=pages_after,
                               current_site_index=idx + 1)

        _refresh_db_gauges()

        # ── phase 2: embed ────────────────────────────────────────────────
        if s.stop_requested:
            with s.lock:
                s.phase = Phase.IDLE
                JOB_STATE.set(0)
            if s.run_id:
                _db_update_run(s.run_id, status="stopped", ended_at=datetime.now(timezone.utc))
            JOB_RUNS.labels(result="stopped").inc()
            return

        with s.lock:
            s.phase = Phase.EMBEDDING
            s.current_site = None
            JOB_STATE.set(2)

        if s.run_id:
            _db_update_run(s.run_id, current_site=None)

        logger.info("Starting embedding phase")
        pages_done, chunks_done = run_embedder(
            dsn=DB_DSN,
            stop_check=lambda: s.stop_requested,
        )
        s.pages_embedded_last = pages_done
        s.chunks_created_last = chunks_done

        # Use DB totals, not the embedder delta (delta is 0 when pages are already embedded)
        pages_total, pages_embedded_total, chunks_total = _refresh_db_gauges()

        with s.lock:
            s.phase = Phase.COMPLETED
            JOB_STATE.set(3)
        if s.run_id:
            _db_update_run(s.run_id, status="completed", ended_at=datetime.now(timezone.utc),
                           pages_crawled=pages_total,
                           pages_embedded=pages_embedded_total,
                           chunks_created=chunks_total)
        JOB_RUNS.labels(result="success").inc()
        logger.info("Pipeline completed. pages_total=%d pages_embedded=%d chunks=%d",
                    pages_total, pages_embedded_total, chunks_total)

    except Exception as exc:
        logger.exception("Pipeline failed")
        with s.lock:
            s.phase = Phase.FAILED
            s.error = str(exc)
            JOB_STATE.set(-1)
        if s.run_id:
            _db_update_run(s.run_id, status="failed", ended_at=datetime.now(timezone.utc),
                           error_message=str(exc))
        JOB_RUNS.labels(result="failed").inc()

    finally:
        s.ended_at = datetime.now(timezone.utc)
        LAST_JOB_END.set(s.ended_at.timestamp())
        JOB_DURATION.observe(time.monotonic() - start)
        s.stop_requested = False


# ── FastAPI app ───────────────────────────────────────────────────────────────

app = FastAPI(title="Point Crawler Service", version="1.0.0")

# Mount search & ask endpoints (internal-only, protected by X-Internal-Key)
app.include_router(search_router)

# Seed in-memory state from the last DB run on startup
_seed_state_from_db()


class SiteConfig(BaseModel):
    url: str
    allowed_domain: str
    name: Optional[str] = None


class JobStatus(BaseModel):
    phase: str
    started_at: Optional[str] = None
    ended_at: Optional[str] = None
    error: Optional[str] = None
    pages_embedded_last_run: int = 0
    chunks_created_last_run: int = 0
    current_site: Optional[str] = None
    current_site_index: int = 0
    total_sites: int = 0
    # Current DB totals (always up-to-date, not per-run deltas)
    pages_total: int = 0
    pages_embedded_total: int = 0
    chunks_total: int = 0


class JobStartRequest(BaseModel):
    # Multi-site: pass an explicit list of sites to crawl.
    # If omitted, all DEFAULT_SITES are crawled.
    sites: Optional[list[SiteConfig]] = None
    follow_external: Optional[bool] = None
    external_max_depth: Optional[int] = None
    # Backward-compat single-site params
    start_url: Optional[str] = None
    allowed_domain: Optional[str] = None


class MessageResponse(BaseModel):
    message: str


class RunSiteRecord(BaseModel):
    id: int
    site_index: int
    site_name: str
    site_url: str
    status: str
    started_at: Optional[str] = None
    ended_at: Optional[str] = None
    pages_crawled: int = 0
    error_message: Optional[str] = None


class RunRecord(BaseModel):
    id: int
    run_type: str
    status: str
    started_at: Optional[str] = None
    ended_at: Optional[str] = None
    total_sites: int = 0
    current_site: Optional[str] = None
    current_site_index: int = 0
    pages_crawled: int = 0
    pages_embedded: int = 0
    chunks_created: int = 0
    error_message: Optional[str] = None
    sites: List[RunSiteRecord] = []


# ── endpoints ─────────────────────────────────────────────────────────────────

@app.get("/health")
def health():
    return {"status": "ok", "phase": _state.phase.value}


@app.get("/status", response_model=JobStatus)
def status():
    pages_total, pages_embedded_total, chunks_total = _refresh_db_gauges()
    return JobStatus(
        phase=_state.phase.value,
        started_at=_state.started_at.isoformat() if _state.started_at else None,
        ended_at=_state.ended_at.isoformat() if _state.ended_at else None,
        error=_state.error,
        pages_embedded_last_run=_state.pages_embedded_last,
        chunks_created_last_run=_state.chunks_created_last,
        current_site=_state.current_site,
        current_site_index=_state.current_site_index,
        total_sites=_state.total_sites,
        pages_total=pages_total,
        pages_embedded_total=pages_embedded_total,
        chunks_total=chunks_total,
    )


@app.get("/sites")
def list_default_sites():
    """Return the default list of sites available for indexing."""
    return DEFAULT_SITES


@app.post("/start", response_model=MessageResponse)
def start_job(body: JobStartRequest = JobStartRequest()):
    """Start a crawl → embed pipeline run for one or more sites."""
    if _state.phase in (Phase.CRAWLING, Phase.EMBEDDING, Phase.STOPPING):
        raise HTTPException(status_code=409, detail=f"Job already running ({_state.phase.value})")

    # Build the effective sites list
    if body.sites:
        sites = [s.model_dump() for s in body.sites]
    elif body.start_url:
        # backward-compat: single-site request
        sites = [{
            "url": body.start_url,
            "allowed_domain": body.allowed_domain or "dgterritorio.gov.pt",
            "name": None,
        }]
    else:
        # default: crawl all configured sites
        sites = list(DEFAULT_SITES)

    follow_external = str(body.follow_external) if body.follow_external is not None else FOLLOW_EXTERNAL
    external_max_depth = str(body.external_max_depth) if body.external_max_depth is not None else EXTERNAL_MAX_DEPTH

    _state.error = None
    _state.stop_requested = False
    _state.pages_embedded_last = 0
    _state.chunks_created_last = 0
    _state.current_site = None
    _state.current_site_index = 0
    _state.total_sites = len(sites)

    t = threading.Thread(target=_run_pipeline, args=(sites, follow_external, external_max_depth), daemon=True)
    _state.thread = t
    t.start()

    return MessageResponse(message=f"Job started for {len(sites)} site(s)")


@app.post("/reindex", response_model=MessageResponse)
def reindex_job():
    """Start embedding-only pipeline — skips crawl, re-embeds pages already in the DB."""
    if _state.phase in (Phase.CRAWLING, Phase.EMBEDDING, Phase.STOPPING):
        raise HTTPException(status_code=409, detail=f"Job already running ({_state.phase.value})")

    _state.error = None
    _state.stop_requested = False
    _state.pages_embedded_last = 0
    _state.chunks_created_last = 0

    t = threading.Thread(target=_run_embed_only, daemon=True)
    _state.thread = t
    t.start()

    return MessageResponse(message="Re-index job started")


@app.post("/stop", response_model=MessageResponse)
def stop_job():
    """Request graceful stop of the running pipeline."""
    if _state.phase not in (Phase.CRAWLING, Phase.EMBEDDING):
        raise HTTPException(status_code=409, detail=f"No active job to stop ({_state.phase.value})")

    _state.stop_requested = True
    with _state.lock:
        _state.phase = Phase.STOPPING
    return MessageResponse(message="Stop requested")


@app.get("/runs", response_model=List[RunRecord])
def list_runs(limit: int = 20):
    """Return the most recent indexing runs from the database (newest first),
    each including its per-site breakdown."""
    limit = max(1, min(limit, 100))
    try:
        conn = psycopg2.connect(DB_DSN)
        cur = conn.cursor()

        # Fetch top-level runs
        cur.execute(
            """
            SELECT id, run_type, status, started_at, ended_at,
                   total_sites, current_site, current_site_index,
                   pages_crawled, pages_embedded, chunks_created, error_message
            FROM indexing_runs
            ORDER BY id DESC
            LIMIT %s
            """,
            (limit,),
        )
        run_rows = cur.fetchall()

        run_ids = [r[0] for r in run_rows]
        site_rows = []
        if run_ids:
            cur.execute(
                """
                SELECT id, run_id, site_index, site_name, site_url,
                       status, started_at, ended_at, pages_crawled, error_message
                FROM indexing_run_sites
                WHERE run_id = ANY(%s)
                ORDER BY run_id DESC, site_index ASC
                """,
                (run_ids,),
            )
            site_rows = cur.fetchall()

        cur.close()
        conn.close()
    except Exception:
        logger.exception("Failed to list indexing_runs")
        raise HTTPException(status_code=500, detail="Database error")

    run_cols = [
        "id", "run_type", "status", "started_at", "ended_at",
        "total_sites", "current_site", "current_site_index",
        "pages_crawled", "pages_embedded", "chunks_created", "error_message",
    ]
    site_cols = [
        "id", "run_id", "site_index", "site_name", "site_url",
        "status", "started_at", "ended_at", "pages_crawled", "error_message",
    ]

    # Group site rows by run_id
    from collections import defaultdict
    sites_by_run: dict = defaultdict(list)
    for sr in site_rows:
        rec = dict(zip(site_cols, sr))
        run_id_val = rec.pop("run_id")
        for f in ("started_at", "ended_at"):
            if rec[f] is not None:
                rec[f] = rec[f].isoformat()
        sites_by_run[run_id_val].append(RunSiteRecord(**rec))

    result = []
    for row in run_rows:
        rec = dict(zip(run_cols, row))
        for f in ("started_at", "ended_at"):
            if rec[f] is not None:
                rec[f] = rec[f].isoformat()
        rec["sites"] = sites_by_run.get(rec["id"], [])
        result.append(RunRecord(**rec))
    return result


@app.get("/metrics")
def metrics():
    """Prometheus-compatible metrics endpoint."""
    _refresh_db_gauges()
    return Response(content=generate_latest(), media_type=CONTENT_TYPE_LATEST)
