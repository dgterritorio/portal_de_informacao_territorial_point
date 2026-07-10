import os
import re
import json
import logging
import time
import psycopg2
import psycopg2.extras
import httpx
from fastapi import APIRouter, Depends, Header, Query, HTTPException
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field
from sentence_transformers import SentenceTransformer
from typing import Optional, Protocol, runtime_checkable

logger = logging.getLogger(__name__)


def _mask(value: str, keep: int = 6) -> str:
    """Return a partially masked string — safe for logging secrets."""
    if not value:
        return "<empty>"
    return value[:keep] + "***" if len(value) > keep else "***"

DSN = os.getenv("DB_DSN", "postgresql://indexer:indexer@point-intelligence-db:5432/siteindex")
MODEL_NAME = os.getenv("EMBEDDING_MODEL", "intfloat/multilingual-e5-base")  # dim=768, multilingual, IR-optimised

# ── internal-only auth ────────────────────────────────────────────────────────
# Requests to /search and /ask must include X-Internal-Key matching this value.
# When INTELLIGENCE_INTERNAL_KEY is not set (local dev), the check is skipped.
_INTERNAL_KEY = os.getenv("INTELLIGENCE_INTERNAL_KEY", "")


def _require_internal_key(x_internal_key: Optional[str] = Header(default=None)) -> None:
    """FastAPI dependency: reject requests that don't carry the correct key."""
    if _INTERNAL_KEY and x_internal_key != _INTERNAL_KEY:
        raise HTTPException(status_code=403, detail="Forbidden: internal endpoint")

router = APIRouter()
embed_model = SentenceTransformer(MODEL_NAME)


# ── LLM provider abstraction ──────────────────────────────────────────────────

@runtime_checkable
class LLMProvider(Protocol):
    """Minimal interface for a chat-completion backend."""
    def complete(self, system: str, user: str, history: list[dict] | None = None) -> str:
        ...


class NullProvider:
    """Fallback — returns the static dummy answer. Used when LLM_PROVIDER=none."""
    def complete(self, system: str, user: str, history: list[dict] | None = None) -> str:
        return _DUMMY_ANSWER


class MistralProvider:
    """
    Calls any OpenAI-compatible /v1/chat/completions endpoint.
    Works with Mistral API, OpenAI, Ollama, vLLM, etc.
    Override LLM_BASE_URL to point at a different backend.
    """

    def __init__(self):
        self.api_key = os.getenv("LLM_API_KEY", "")
        self.base_url = os.getenv("LLM_BASE_URL", "https://api.mistral.ai/v1").rstrip("/")
        self.model = os.getenv("LLM_MODEL", "mistral-small-latest")
        self.max_tokens = int(os.getenv("LLM_MAX_TOKENS", "1024"))
        self.temperature = float(os.getenv("LLM_TEMPERATURE", "0.1"))

    def complete(self, system: str, user: str, history: list[dict] | None = None) -> str:
        headers = {
            "Content-Type": "application/json",
            "Authorization": f"Bearer {self.api_key}",
        }
        messages = [{"role": "system", "content": system}]
        for turn in (history or []):
            messages.append({"role": turn["role"], "content": turn["content"]})
        messages.append({"role": "user", "content": user})
        payload = {
            "model": self.model,
            "messages": messages,
            "max_tokens": self.max_tokens,
            "temperature": self.temperature,
        }
        url = f"{self.base_url}/chat/completions"
        logger.debug(
            "MistralProvider.complete  url=%s  model=%s  history_turns=%d  user_msg_len=%d",
            url, self.model, len(history or []), len(user),
        )
        t0 = time.monotonic()
        try:
            with httpx.Client(timeout=60) as client:
                response = client.post(url, headers=headers, json=payload)
                response.raise_for_status()
                answer = response.json()["choices"][0]["message"]["content"].strip()
            elapsed = time.monotonic() - t0
            logger.info(
                "MistralProvider.complete OK  model=%s  elapsed=%.2fs  answer_len=%d",
                self.model, elapsed, len(answer),
            )
            return answer
        except httpx.TimeoutException as exc:
            elapsed = time.monotonic() - t0
            logger.error(
                "MistralProvider.complete TIMEOUT after %.2fs  url=%s: %s",
                elapsed, url, exc, exc_info=True,
            )
            raise
        except httpx.HTTPStatusError as exc:
            elapsed = time.monotonic() - t0
            logger.error(
                "MistralProvider.complete HTTP error after %.2fs  status=%s  body=%s",
                elapsed, exc.response.status_code, exc.response.text[:500], exc_info=True,
            )
            raise
        except Exception as exc:
            elapsed = time.monotonic() - t0
            logger.error(
                "MistralProvider.complete unexpected error after %.2fs: %s",
                elapsed, exc, exc_info=True,
            )
            raise


def _build_provider() -> LLMProvider:
    provider_name = os.getenv("LLM_PROVIDER", "none").lower()
    api_key = os.getenv("LLM_API_KEY", "")
    model = os.getenv("LLM_MODEL", "mistral-small-latest")
    base_url = os.getenv("LLM_BASE_URL", "https://api.mistral.ai/v1")

    logger.info(
        "LLM config — LLM_PROVIDER=%r  LLM_BASE_URL=%s  LLM_MODEL=%s  LLM_API_KEY=%s",
        provider_name, base_url, model, _mask(api_key),
    )

    if provider_name == "mistral":
        if not api_key:
            logger.warning(
                "LLM_PROVIDER=mistral but LLM_API_KEY is empty — falling back to NullProvider "
                "(stub mode). Set LLM_API_KEY in the environment/secret and restart the service."
            )
            return NullProvider()
        logger.info(
            "LLM provider selected: MistralProvider  base_url=%s  model=%s  "
            "max_tokens=%s  temperature=%s",
            base_url, model,
            os.getenv("LLM_MAX_TOKENS", "1024"),
            os.getenv("LLM_TEMPERATURE", "0.1"),
        )
        return MistralProvider()

    logger.warning(
        "LLM_PROVIDER=%r is not a recognised provider — using NullProvider (stub mode). "
        "Set LLM_PROVIDER=mistral to enable real LLM answers.",
        provider_name,
    )
    return NullProvider()


_llm_provider: LLMProvider = _build_provider()
logger.info("Active LLM provider class: %s", type(_llm_provider).__name__)

_SYSTEM_PROMPT = (
    "És um assistente especializado em informação geográfica e territorial portuguesa. "
    "Se alguém perguntar o teu nome, responde que és o Geo. "
    "Se a questão foi feita em Português, responde SEMPRE em português europeu formal, sem usar a segunda pessoa do singular (tu/teu). "
    "Se a questão foi feita em Inglês, responde em Inglês. "
    "Usa APENAS a informação fornecida no contexto para responder. Não inventes factos nem acrescentes informação que não esteja no contexto. "
    "Podes responder a saudações e despedidas de forma cordial e breve. "
    "Não uses marcadores de citação como [1], [2] ou similares na resposta. "
    "Quando a resposta se encontra parcialmente no contexto, responde com o que tens e indica claramente o que não foi possível confirmar. "
    "Quando não tens informação suficiente no contexto, diz exatamente: 'Não encontrei informação sobre isso nos dados disponíveis.' "
    "Se a resposta referir páginas ou seções do portal da DGT, inclui sempre link para a página mencionada. "
    "Se o contexto incluir um URL relevante para a pergunta, menciona-o na resposta."
    "Sê conciso e objetivo. Evita respostas excessivamente longas."
)


def _get_conn():
    """Open a fresh connection for each request to avoid stale-connection issues."""
    return psycopg2.connect(DSN)


# ── models ────────────────────────────────────────────────────────────────────

class SearchResult(BaseModel):
    url: str
    title: Optional[str]
    chunk: str
    score: float
    is_external: bool


class HistoryMessage(BaseModel):
    role: str   # "user" or "assistant"
    content: str


class AskRequest(BaseModel):
    question: str
    k: int = Field(default=20, ge=1, le=20)
    external: Optional[bool] = None
    stream: bool = False
    history: list[HistoryMessage] = []


class AskResponse(BaseModel):
    question: str
    answer: str
    sources: list[SearchResult]


# ── helpers ───────────────────────────────────────────────────────────────────

# Reciprocal Rank Fusion constant (standard default = 60)
_RRF_K = 60


def _retrieve(query: str, k: int, external: Optional[bool]) -> list[dict]:
    """Hybrid retrieval: vector similarity + Portuguese full-text search combined
    with Reciprocal Rank Fusion (RRF), deduplicated to the best chunk per page."""
    # E5 models require a "query: " prefix at search time to match the
    # "passage: " prefix applied to documents at embed time.
    query_vec = embed_model.encode([f"query: {query}"])[0].tolist()
    pool = k * 4  # candidate pool per retrieval method

    ext_clause = ""
    ext_params: list = []
    if external is not None:
        ext_clause = "AND p.is_external = %s"
        ext_params = [external]

    # Parameter order must match the %s placeholders in the SQL below:
    #   vec_candidates : query_vec (ORDER BY), ext_params, pool
    #   fts_candidates : query (ts_rank_cd), query (@@), ext_params, pool
    #   final          : k
    params: list = (
        [query_vec] + ext_params + [pool]
        + [query, query] + ext_params + [pool]
        + [k]
    )

    sql = f"""
    WITH vec_candidates AS (
        SELECT c.id, c.page_id, c.content, p.url, p.title, p.is_external,
               c.embedding <=> %s::vector AS vec_dist
        FROM page_chunks c
        JOIN pages p ON p.id = c.page_id
        WHERE c.embedding IS NOT NULL {ext_clause}
        ORDER BY vec_dist
        LIMIT %s
    ),
    vec_ranked AS (
        SELECT *, ROW_NUMBER() OVER (ORDER BY vec_dist) AS rank
        FROM vec_candidates
    ),
    fts_candidates AS (
        SELECT c.id,
               ts_rank_cd(c.content_tsv, plainto_tsquery('portuguese', %s)) AS fts_score
        FROM page_chunks c
        JOIN pages p ON p.id = c.page_id
        WHERE c.content_tsv @@ plainto_tsquery('portuguese', %s) {ext_clause}
        ORDER BY fts_score DESC
        LIMIT %s
    ),
    fts_ranked AS (
        SELECT *, ROW_NUMBER() OVER (ORDER BY fts_score DESC) AS rank
        FROM fts_candidates
    ),
    combined AS (
        -- chunks found by vector search (optionally also found by FTS)
        SELECT v.page_id, v.content, v.url, v.title, v.is_external,
               1.0 / ({_RRF_K} + v.rank)
                 + COALESCE(1.0 / ({_RRF_K} + f.rank), 0) AS score
        FROM vec_ranked v
        LEFT JOIN fts_ranked f ON f.id = v.id

        UNION ALL

        -- chunks found ONLY by FTS (not in vector results)
        SELECT c.page_id, c.content, p.url, p.title, p.is_external,
               1.0 / ({_RRF_K} + f.rank) AS score
        FROM fts_ranked f
        JOIN page_chunks c ON c.id = f.id
        JOIN pages p ON p.id = c.page_id
        WHERE NOT EXISTS (SELECT 1 FROM vec_ranked v WHERE v.id = f.id)
    ),
    deduped AS (
        SELECT DISTINCT ON (page_id) *
        FROM combined
        ORDER BY page_id, score DESC
    )
    SELECT url, title, content AS chunk, score, is_external
    FROM deduped
    ORDER BY score DESC
    LIMIT %s
    """

    conn = _get_conn()
    try:
        with conn, conn.cursor(cursor_factory=psycopg2.extras.DictCursor) as cur:
            cur.execute(sql, params)
            return [dict(row) for row in cur.fetchall()]
    finally:
        conn.close()


_DUMMY_ANSWER = "O módulo de geração de respostas está temporariamente desativado. Utilize a pesquisa para encontrar informação relevante."


# ── chunk cleaning for LLM context ────────────────────────────────────────────

# Minimum RRF score a chunk must have to be included in the LLM context.
# RRF rank-1 gives ~1/(60+1) ≈ 0.0164; two concurrent rank-1 results ≈ 0.033.
# Chunks below this threshold are almost always tangentially related listing pages.
# Override via RAG_MIN_CHUNK_SCORE env var.
_MIN_CHUNK_SCORE = float(os.getenv("RAG_MIN_CHUNK_SCORE", "0.015"))

# Minimum characters a chunk must have after cleaning to be worth sending to the LLM.
_MIN_CHUNK_CHARS = 80

# Boilerplate patterns to strip from crawled page chunks before LLM injection.
# Compiled once at module load for performance.
_NOISE_PATTERNS = [
    # Site header repeated on every DGT page
    re.compile(r"^Dire[cç][aã]o-Geral do Territ[oó]rio\s*", re.IGNORECASE),
    # Skip-navigation link present on every page
    re.compile(r"Passar para o conte[uú]do principal\s*", re.IGNORECASE),
    # CMS listing fragment: "<Category> Ler mais sobre" (e.g. "Cadastro Ler mais sobre")
    re.compile(r"\b\w[\w\s]{0,30}?\s+Ler mais sobre\s*", re.IGNORECASE),
    # Standalone "Ler mais" left after the category word is stripped
    re.compile(r"\bLer mais\b\s*", re.IGNORECASE),
]


def _clean_chunk(text: str) -> str:
    """Strip known navigation boilerplate from a crawled-page chunk."""
    for pattern in _NOISE_PATTERNS:
        text = pattern.sub("", text)
    text = re.sub(r"[ \t]{2,}", " ", text)    # collapse runs of spaces/tabs
    text = re.sub(r"\n{3,}", "\n\n", text)    # collapse 3+ blank lines → one break
    return text.strip()


def _prepare_chunks_for_llm(chunks: list[dict]) -> list[dict]:
    """
    Filter and clean retrieved chunks before they are serialised into the LLM prompt.
    The original chunk list (used for source citations) is never modified.

    Steps:
      1. Drop chunks below RAG_MIN_CHUNK_SCORE (low-relevance listing pages).
      2. Strip navigation boilerplate from the chunk text.
      3. Drop chunks whose cleaned text is shorter than _MIN_CHUNK_CHARS.
    """
    result = []
    for c in chunks:
        if c["score"] < _MIN_CHUNK_SCORE:
            logger.debug(
                "llm-filter: dropped low-score chunk  url=%s  score=%.4f",
                c["url"], c["score"],
            )
            continue

        cleaned = _clean_chunk(c["chunk"])

        if len(cleaned) < _MIN_CHUNK_CHARS:
            logger.debug(
                "llm-filter: dropped short chunk after cleaning  url=%s  len=%d",
                c["url"], len(cleaned),
            )
            continue

        result.append({**c, "chunk": cleaned})

    logger.info(
        "llm-filter: %d/%d chunks kept for LLM context",
        len(result), len(chunks),
    )
    return result


def _build_user_message(question: str, chunks: list[dict]) -> str:
    """Format retrieved chunks as a numbered context block followed by the question."""
    context_lines = []
    for c in chunks:
        title = c.get("title") or ""
        header = c['url'] + (f" — {title}" if title else "")
        context_lines.append(f"{header}\n{c['chunk']}")
    context = "\n\n".join(context_lines)
    return f"Contexto:\n{context}\n\nPergunta: {question}"


# ── endpoints ─────────────────────────────────────────────────────────────────

@router.get("/search", response_model=list[SearchResult], dependencies=[Depends(_require_internal_key)])
def search(
    q: str = Query(..., min_length=2, description="Natural language query"),
    k: int = Query(10, ge=1, le=50),
    external: Optional[bool] = Query(None, description="Filter internal/external"),
):
    """Semantic search over crawled pages. Returns top-k matching chunks."""
    rows = _retrieve(q, k, external)
    return [
        SearchResult(
            url=r["url"],
            title=r["title"],
            chunk=r["chunk"],
            score=float(r["score"]),
            is_external=r["is_external"],
        )
        for r in rows
    ]


@router.post("/ask", response_model=AskResponse, dependencies=[Depends(_require_internal_key)])
def ask(body: AskRequest):
    """
    RAG endpoint. Retrieves top-k chunks via hybrid search, then asks the
    configured LLM provider to answer the question using those chunks as context.
    Falls back to the dummy answer if the LLM call fails.
    """
    chunks = _retrieve(body.question, body.k, body.external)
    sources = [
        SearchResult(
            url=c["url"],
            title=c["title"],
            chunk=c["chunk"],
            score=float(c["score"]),
            is_external=c["is_external"],
        )
        for c in chunks
    ]

    llm_chunks = _prepare_chunks_for_llm(chunks)
    history = [{"role": m.role, "content": m.content} for m in body.history]

    logger.info(
        "ask  provider=%s  question_len=%d  chunks=%d  llm_chunks=%d  history_turns=%d",
        type(_llm_provider).__name__, len(body.question), len(chunks), len(llm_chunks), len(history),
    )

    try:
        user_message = _build_user_message(body.question, llm_chunks)
        answer = _llm_provider.complete(_SYSTEM_PROMPT, user_message, history=history)
        logger.info("ask OK  answer_len=%d", len(answer))
    except Exception as exc:
        logger.error(
            "ask: LLM provider (%s) raised an exception — returning dummy answer: %s",
            type(_llm_provider).__name__, exc, exc_info=True,
        )
        answer = _DUMMY_ANSWER

    return AskResponse(question=body.question, answer=answer, sources=sources)


@router.get("/ask/stream", dependencies=[Depends(_require_internal_key)])
def ask_stream(
    q: str = Query(..., min_length=2),
    k: int = Query(20, ge=1, le=20),
    external: Optional[bool] = Query(None),
):
    """
    Streaming RAG endpoint. Emits sources first, then the full answer as a
    single token (streaming within the LLM call is not yet implemented).
    """
    chunks = _retrieve(q, k, external)
    sources = [
        {"url": c["url"], "title": c["title"], "score": float(c["score"])}
        for c in chunks
    ]

    llm_chunks = _prepare_chunks_for_llm(chunks)

    logger.info(
        "ask_stream  provider=%s  question_len=%d  chunks=%d  llm_chunks=%d",
        type(_llm_provider).__name__, len(q), len(chunks), len(llm_chunks),
    )

    try:
        user_message = _build_user_message(q, llm_chunks)
        answer = _llm_provider.complete(_SYSTEM_PROMPT, user_message)
        logger.info("ask_stream OK  answer_len=%d", len(answer))
    except Exception as exc:
        logger.error(
            "ask_stream: LLM provider (%s) raised an exception — returning dummy answer: %s",
            type(_llm_provider).__name__, exc, exc_info=True,
        )
        answer = _DUMMY_ANSWER

    def _generate():
        yield f"data: {json.dumps({'sources': sources})}\n\n"
        yield f"data: {json.dumps({'token': answer})}\n\n"
        yield f"data: {json.dumps({'done': True})}\n\n"

    return StreamingResponse(_generate(), media_type="text/event-stream")
