#!/bin/sh
set -e

# ---------------------------------------------------------------------------
# Docker entrypoint for point-web
#
# Patches /app/public/config.json with runtime analytics env vars before
# starting the Next.js standalone server.
#
# Supported env vars:
#   UMAMI_WEBSITE_ID  — Umami website UUID (required to enable tracking)
#   UMAMI_URL         — Base URL of the Umami instance (e.g. https://host/umami)
# ---------------------------------------------------------------------------

node -e "
  const fs = require('fs');
  const path = '/app/public/config.json';
  const cfg = JSON.parse(fs.readFileSync(path, 'utf8'));

  if (process.env.UMAMI_WEBSITE_ID || process.env.UMAMI_URL) {
    if (!cfg.analytics) cfg.analytics = {};
    if (process.env.UMAMI_WEBSITE_ID) cfg.analytics.websiteId = process.env.UMAMI_WEBSITE_ID;
    if (process.env.UMAMI_URL)        cfg.analytics.umamiUrl  = process.env.UMAMI_URL;
    fs.writeFileSync(path, JSON.stringify(cfg, null, 2));
    console.log('config.json: analytics patched from env vars');
  }
"

exec node server.js

