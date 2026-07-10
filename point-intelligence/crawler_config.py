"""
Crawler exclusion configuration loader.

Reads a YAML file whose path is taken from:
  1. The ``path`` argument passed to ``CrawlerConfig(path=...)``
  2. The ``INTELLIGENCE_CONFIG_FILE`` environment variable
  3. ``config/crawler_config.yaml`` relative to this file (default)

The file must contain two optional top-level keys:

  exclude_urls  : list of regex strings matched against the full URL.
                  Links matching any pattern are never followed or indexed.

  exclude_terms : list of regex strings matched against a page's plain-text.
                  Pages matching any pattern are discarded before storage.

All patterns are compiled case-insensitively. Invalid patterns are logged
and skipped so a bad entry never takes down the whole crawl.
"""

import os
import re
import logging

try:
    import yaml
    _YAML_AVAILABLE = True
except ImportError:  # pragma: no cover
    _YAML_AVAILABLE = False

logger = logging.getLogger(__name__)

_DEFAULT_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "config", "crawler_config.yaml")
_DEFAULT_CONFIG: dict = {"exclude_urls": [], "exclude_terms": []}


def _load_raw(path: str) -> dict:
    """Read the YAML file and return its contents, or the default dict on any error."""
    if not _YAML_AVAILABLE:
        logger.warning("pyyaml is not installed — crawler exclusion config is disabled")
        return dict(_DEFAULT_CONFIG)
    try:
        with open(path, encoding="utf-8") as fh:
            data = yaml.safe_load(fh) or {}
        logger.info("Loaded crawler exclusion config from %s", path)
        return {**_DEFAULT_CONFIG, **data}
    except FileNotFoundError:
        logger.debug("No crawler config file at %s — using empty exclusion lists", path)
        return dict(_DEFAULT_CONFIG)
    except Exception:
        logger.exception("Failed to load crawler config from %s — using empty exclusion lists", path)
        return dict(_DEFAULT_CONFIG)


def _compile(pattern_list: list) -> list:
    """Compile a list of regex strings into re.Pattern objects, skipping invalid ones."""
    compiled = []
    for raw in (pattern_list or []):
        try:
            compiled.append(re.compile(raw, re.IGNORECASE))
        except re.error as exc:
            logger.warning("Skipping invalid exclusion pattern %r: %s", raw, exc)
    return compiled


class CrawlerConfig:
    """Immutable snapshot of the exclusion rules loaded from the config file."""

    def __init__(self, path: str | None = None):
        resolved = path or os.getenv("INTELLIGENCE_CONFIG_FILE", _DEFAULT_PATH)
        raw = _load_raw(resolved)
        self.exclude_url_patterns: list = _compile(raw.get("exclude_urls", []))
        self.exclude_term_patterns: list = _compile(raw.get("exclude_terms", []))
        logger.info(
            "CrawlerConfig ready — %d URL exclusion(s), %d term exclusion(s)",
            len(self.exclude_url_patterns),
            len(self.exclude_term_patterns),
        )

    # ── public helpers ────────────────────────────────────────────────────────

    def is_url_excluded(self, url: str) -> bool:
        """Return True if *url* matches any exclude_urls pattern."""
        return any(p.search(url) for p in self.exclude_url_patterns)

    def is_text_excluded(self, text: str) -> bool:
        """Return True if *text* matches any exclude_terms pattern."""
        return any(p.search(text) for p in self.exclude_term_patterns)

    @property
    def deny_url_patterns(self) -> list:
        """Raw pattern strings suitable for ``LinkExtractor(deny=...)``."""
        return [p.pattern for p in self.exclude_url_patterns]

