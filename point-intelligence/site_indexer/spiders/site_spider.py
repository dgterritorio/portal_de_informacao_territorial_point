import scrapy
from scrapy.linkextractors import LinkExtractor
from scrapy.spiders import CrawlSpider, Rule
from urllib.parse import urlparse
from bs4 import BeautifulSoup
from site_indexer.items import PageItem
from crawler_config import CrawlerConfig


class SiteSpider(CrawlSpider):
    name = "site"

    def __init__(self, start_url="https://example.com", allowed_domain=None, *args, **kwargs):
        self.start_url = start_url.rstrip("/")
        self.start_urls = [self.start_url]
        # Use the explicit allowed_domain if provided (covers subdomains),
        # otherwise restrict to the exact hostname of the start URL.
        # Example: allowed_domain=dgterritorio.gov.pt will also follow
        #          sub.dgterritorio.gov.pt links as internal.
        self.allowed_domains = [allowed_domain or urlparse(self.start_url).netloc]
        self._external_visited = set()
        self._cfg: CrawlerConfig | None = None  # loaded in _set_crawler

        super().__init__(*args, **kwargs)

    def _set_crawler(self, crawler):
        super()._set_crawler(crawler)
        follow_external = crawler.settings.getbool("FOLLOW_EXTERNAL", False)
        self.external_max_depth = crawler.settings.getint("EXTERNAL_MAX_DEPTH", 1)

        # Load exclusion config — honour an explicit Scrapy setting so the
        # config file path can be overridden per-job via -s INTELLIGENCE_CONFIG_FILE=...
        config_path = crawler.settings.get("INTELLIGENCE_CONFIG_FILE", None)
        self._cfg = CrawlerConfig(path=config_path)
        deny = self._cfg.deny_url_patterns

        self.rules = (
            # Always follow links within the seed domain; exclude configured URLs
            Rule(
                LinkExtractor(allow_domains=self.allowed_domains, deny=deny),
                callback="parse_page",
                follow=True,
            ),
            # External links: follow deeper only when FOLLOW_EXTERNAL is True
            Rule(
                LinkExtractor(deny_domains=self.allowed_domains, deny=deny),
                callback="parse_external_page",
                follow=follow_external,
            ),
        )
        self._compile_rules()

    def parse_page(self, response):
        item = self._make_item(response, is_external=False)
        if item is not None:
            yield item

    def parse_external_page(self, response):
        domain = urlparse(response.url).netloc

        # Track depth per external domain; stop when EXTERNAL_MAX_DEPTH reached
        depth = response.meta.get("external_depth", 1)
        if depth > self.external_max_depth:
            return

        self._external_visited.add(domain)
        item = self._make_item(response, is_external=True)
        if item is not None:
            yield item

        # Propagate incremented depth to any further requests this page spawns
        response.meta["external_depth"] = depth + 1

    # Content-Type prefixes that carry no human-readable prose worth indexing.
    _NON_TEXT_CONTENT_TYPES = (
        "application/json",
        "application/ld+json",
        "application/geo+json",
        "application/vnd.geo+json",
        "application/xml",
        "text/xml",
        "application/rss+xml",
        "application/atom+xml",
        "application/octet-stream",
    )

    def _make_item(self, response, is_external):
        cfg = self._cfg

        # Belt-and-suspenders URL check (LinkExtractor deny already blocks most,
        # but some URLs are only known after redirect resolution)
        if cfg and cfg.is_url_excluded(response.url):
            self.logger.debug("Dropping URL-excluded page: %s", response.url)
            return None

        # Drop responses whose Content-Type indicates non-prose machine data.
        content_type = response.headers.get("Content-Type", b"").decode("utf-8", errors="ignore").lower()
        if any(content_type.startswith(ct) for ct in self._NON_TEXT_CONTENT_TYPES):
            self.logger.debug("Dropping non-text page (%s): %s", content_type.split(";")[0].strip(), response.url)
            return None

        soup = BeautifulSoup(response.text, "lxml")
        for tag in soup(["script", "style", "noscript", "nav", "footer", "header"]):
            tag.decompose()
        text = " ".join(soup.get_text(separator=" ").split())

        # Term exclusion: discard pages whose content matches any configured pattern
        if cfg and cfg.is_text_excluded(text):
            self.logger.debug("Dropping term-excluded page: %s", response.url)
            return None

        title_tag = soup.find("title")
        title = title_tag.string.strip() if title_tag else None
        return PageItem(
            url=response.url,
            title=title,
            text_content=text,
            is_external=is_external,
            metadata={"status": response.status},
        )
