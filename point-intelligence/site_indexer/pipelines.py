import hashlib
import psycopg2
from psycopg2.extras import Json
from scrapy import signals
from scrapy.exceptions import DropItem
from itemadapter import ItemAdapter
from crawler_config import CrawlerConfig


class PostgresPipeline:
    def __init__(self, dsn):
        self.dsn = dsn
        self._cfg: CrawlerConfig | None = None

    @classmethod
    def from_crawler(cls, crawler):
        pipe = cls(dsn=crawler.settings.get("DB_DSN"))
        crawler.signals.connect(pipe.spider_opened, signal=signals.spider_opened)
        crawler.signals.connect(pipe.spider_closed, signal=signals.spider_closed)
        return pipe

    def spider_opened(self, spider):
        self.conn = psycopg2.connect(self.dsn)
        self.cur = self.conn.cursor()
        # Re-use the same config the spider loaded (via its reference), or
        # load our own copy so the pipeline works even without the spider.
        self._cfg = getattr(spider, "_cfg", None) or CrawlerConfig()

    def spider_closed(self, spider):
        self.conn.commit()
        self.cur.close()
        self.conn.close()

    def process_item(self, item, spider):
        adapter = ItemAdapter(item)

        # Secondary exclusion guard — catches anything the spider may have missed
        # (e.g. pages discovered via redirect whose final URL was not pre-filtered).
        if self._cfg:
            url = adapter.get("url", "")
            text = adapter.get("text_content", "")
            if self._cfg.is_url_excluded(url):
                raise DropItem(f"URL excluded by config: {url}")
            if self._cfg.is_text_excluded(text):
                raise DropItem(f"Term exclusion matched for: {url}")

        text_content = adapter.get("text_content") or ""
        content_hash = hashlib.sha256(text_content.encode()).hexdigest()
        url = adapter.get("url")

        try:
            # Fetch the stored hash before the upsert so we can compare old vs new.
            # EXCLUDED is not available in RETURNING, so a pre-upsert SELECT is the
            # only reliable way to detect content changes.
            self.cur.execute("SELECT content_hash FROM pages WHERE url = %s", (url,))
            existing = self.cur.fetchone()
            old_hash = existing[0] if existing else None

            self.cur.execute(
                """
                INSERT INTO pages (url, title, text_content, content_hash, is_external, metadata)
                VALUES (%s, %s, %s, %s, %s, %s)
                ON CONFLICT (url) DO UPDATE
                  SET title        = EXCLUDED.title,
                      text_content = EXCLUDED.text_content,
                      content_hash = EXCLUDED.content_hash,
                      is_external  = EXCLUDED.is_external,
                      crawled_at   = now()
                RETURNING id
                """,
                (
                    url,
                    adapter.get("title"),
                    text_content,
                    content_hash,
                    adapter.get("is_external", False),
                    Json(adapter.get("metadata") or {}),
                ),
            )
            page_id = self.cur.fetchone()[0]

            # Only invalidate chunks when the page content has actually changed.
            # New pages (old_hash is None) have no chunks to delete.
            # Unchanged pages keep their existing embeddings, saving embed time.
            if old_hash is not None and old_hash != content_hash:
                self.cur.execute("DELETE FROM page_chunks WHERE page_id = %s", (page_id,))

            self.conn.commit()
        except Exception:
            self.conn.rollback()
            raise

        return item
