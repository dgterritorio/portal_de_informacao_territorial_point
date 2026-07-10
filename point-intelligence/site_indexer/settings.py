import os

BOT_NAME = "site_indexer"
SPIDER_MODULES = ["site_indexer.spiders"]

# Ignore SSL certificate errors (e.g. hostname mismatch on government subdomains).
# DOWNLOADER_CLIENT_TLS_VERIFY is not a real Scrapy setting; the actual hook is
# DOWNLOADER_CLIENTCONTEXTFACTORY which points to our custom OpenSSL context.
DOWNLOADER_CLIENTCONTEXTFACTORY = 'site_indexer.contextfactory.NoVerifySSLContextFactory'

# These are government sites operated by DGT; robots.txt compliance is not
# required and causes noisy errors for unreachable subdomains.
ROBOTSTXT_OBEY = False
DOWNLOAD_DELAY = 0.5
CONCURRENT_REQUESTS_PER_DOMAIN = 4
DUPEFILTER_CLASS = "scrapy.dupefilters.RFPDupeFilter"

ITEM_PIPELINES = {
    "site_indexer.pipelines.PostgresPipeline": 300,
}

DB_DSN = os.getenv("DB_DSN", "postgresql://indexer:indexer@localhost:5433/siteindex")

# ── external crawling ─────────────────────────────────────────────────────────
# Set FOLLOW_EXTERNAL = True to crawl pages linked from external domains,
# not just index the first page of each external link.
# EXTERNAL_MAX_DEPTH limits how many hops deep the spider follows on external
# sites (1 = only the directly linked page, 2 = one level further, etc.)
FOLLOW_EXTERNAL = True
EXTERNAL_MAX_DEPTH = 2

