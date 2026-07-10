// =============================================================================
// PoInT Load Testing — Smoke Test
// =============================================================================
// Quick validation that all test scenarios work against production.
// Runs with 1 VU for 1 minute — just enough to verify connectivity and
// that no endpoints return unexpected errors.
//
// Usage:
//   k6 run scripts/smoke-test.js
// =============================================================================

import http from 'k6/http';
import { sleep, group } from 'k6';
import { randomItem } from 'https://jslib.k6.io/k6-utils/1.4.0/index.js';
import { BASE_URL, SEARCH_TERMS, INDICATOR_IDS, CMS_SLOTS, CMS_PAGE_SLUGS, LOCALES, INTELLIGENCE_QUESTIONS } from '../config/env.production.js';
import { smokeThresholds } from '../config/thresholds.js';
import { checkOk, checkJson, checkSearch, checkHealth, checkPage, checkRateLimited } from '../helpers/checks.js';
import { getAuthParams, acquireToken, clearTokenCache } from '../helpers/auth.js';

// ---------------------------------------------------------------------------
// Test Configuration
// ---------------------------------------------------------------------------
export const options = {
  thresholds: smokeThresholds,
  vus: 1,
  iterations: 1, // Run each endpoint exactly once (completes in seconds, not 1 minute)
};

// ---------------------------------------------------------------------------
// Helper
// ---------------------------------------------------------------------------
function url(path, params = {}) {
  const qs = Object.entries(params)
    .filter(([, v]) => v !== undefined && v !== null)
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
    .join('&');
  return qs ? `${BASE_URL}${path}?${qs}` : `${BASE_URL}${path}`;
}

// ---------------------------------------------------------------------------
// setup — acquire auth token
// ---------------------------------------------------------------------------
export function setup() {
  const token = acquireToken();
  if (token) {
    console.log('Auth token acquired for smoke test');
  } else {
    console.warn('Auth token NOT acquired — authenticated endpoints will be skipped');
  }
  return { hasAuth: !!token };
}

// ---------------------------------------------------------------------------
// teardown
// ---------------------------------------------------------------------------
export function teardown() {
  clearTokenCache();
}

// ---------------------------------------------------------------------------
// Default function — hit every endpoint once
// ---------------------------------------------------------------------------
export default function (data) {
  const locale = randomItem(LOCALES);
  const term = randomItem(SEARCH_TERMS);
  const indicatorId = randomItem(INDICATOR_IDS);
  const slot = randomItem(CMS_SLOTS);
  const slug = randomItem(CMS_PAGE_SLUGS);

  console.log('=== PoInT Smoke Test ===');
  console.log(`Target: ${BASE_URL}`);
  console.log(`Auth available: ${data.hasAuth}`);

  // ---- Public Endpoints ----
  group('P1 — Homepage', () => {
    const res = http.get(`${BASE_URL}/`, { tags: { type: 'page' } });
    checkPage(res, 'homepage');
  });

  group('P2 — Catalog Search', () => {
    const res = http.get(url('/api/catalog/search', { q: term, page: 0, size: 10 }), { tags: { type: 'search' } });
    checkSearch(res, 'catalog-search');
  });

  group('P3 — Catalog Filters', () => {
    const res = http.get(url('/api/catalog/filters/temas'), { tags: { type: 'api' } });
    checkJson(res, 'catalog-filters');
  });

  group('P4 — OGC Search', () => {
    const res = http.get(url('/api/ogc/search', { q: term, limit: 10 }), { tags: { type: 'search' } });
    checkSearch(res, 'ogc-search');
  });

  group('P5 — OGC Point Search', () => {
    const res = http.get(url('/api/ogc/point-search', { q: term }), { tags: { type: 'search' } });
    checkSearch(res, 'ogc-point-search');
  });

  group('P6 — OGC Categories', () => {
    const res = http.get(url('/api/ogc/categories'), { tags: { type: 'api' } });
    checkJson(res, 'ogc-categories');
  });

  group('P7 — Observatorio Indicators', () => {
    const res = http.get(url('/api/observatorio/indicators'), { tags: { type: 'api' } });
    checkJson(res, 'observatorio-indicators');
  });

  group('P8 — Observatorio Aggregate', () => {
    const res = http.get(url(`/api/observatorio/indicators/2612/history`), { tags: { type: 'api' } });
    checkJson(res, 'observatorio-aggregate');
  });

  group('P11 — DGT Navigation', () => {
    const res = http.get(url('/api/dgt/navigation', { locale }), { tags: { type: 'api' } });
    checkJson(res, 'dgt-navigation');
  });

  group('P12 — Info Systems', () => {
    const res = http.get(url('/api/info-systems'), { tags: { type: 'api' } });
    checkJson(res, 'info-systems');
  });

  group('P13 — RNDG Entries', () => {
    const res = http.get(url('/api/v1/rndg/entries', { page: 0, size: 10 }), { tags: { type: 'api' } });
    checkJson(res, 'rndg-entries');
  });

  group('P14 — RNDG Facets', () => {
    const res = http.get(url('/api/v1/rndg/facets'), { tags: { type: 'api' } });
    checkJson(res, 'rndg-facets');
  });

  group('P15 — OGC Health', () => {
    const res = http.get(url('/api/ogc/health'), { tags: { type: 'api' } });
    checkHealth(res, 'ogc-health');
  });

  group('P16 — IntelliGT Health', () => {
    const res = http.get(url('/api/intelligt/health'), { tags: { type: 'api' } });
    checkHealth(res, 'intelligt-health');
  });

  // ---- Frontend Pages ----
  group('F1 — Homepage Full', () => {
    const res = http.get(`${BASE_URL}/`, {
      tags: { type: 'page' },
      headers: { 'Accept': 'text/html', 'User-Agent': 'k6-smoke-test' },
    });
    checkPage(res, 'homepage-full');
  });

  group('F2 — Search Page', () => {
    const res = http.get(`${BASE_URL}/?q=${encodeURIComponent(term)}`, {
      tags: { type: 'page' },
      headers: { 'Accept': 'text/html', 'User-Agent': 'k6-smoke-test' },
    });
    checkPage(res, 'search-page');
  });

  group('F3 — Backoffice', () => {
    const res = http.get(`${BASE_URL}/backoffice`, {
      tags: { type: 'page' },
      headers: { 'Accept': 'text/html', 'User-Agent': 'k6-smoke-test' },
    });
    checkPage(res, 'backoffice');
  });

  // ---- Authenticated Endpoints (only if token available) ----
  if (data.hasAuth) {
    const authParams = getAuthParams({ type: 'api' });

    group('A1 — User Profile', () => {
      const res = http.get(url('/api/user/profile'), authParams);
      checkJson(res, 'user-profile');
    });

    group('A2 — User Alerts', () => {
      const res = http.get(url('/api/v1/alerts'), authParams);
      checkJson(res, 'user-alerts');
    });

    group('A3 — Search History', () => {
      const res = http.get(url('/api/user/search-history'), authParams);
      checkJson(res, 'search-history');
    });

    group('A4 — User Messages', () => {
      const res = http.get(url('/api/user/messages'), authParams);
      checkJson(res, 'user-messages');
    });

    group('A5 — Unread Count', () => {
      const res = http.get(url('/api/user/messages/unread-count'), authParams);
      checkJson(res, 'unread-count');
    });

    group('A6 — Intelligence Ask', () => {
      authParams.headers['Content-Type'] = 'application/json';
      const question = randomItem(INTELLIGENCE_QUESTIONS);
      const res = http.post(url('/api/intelligence/ask'), JSON.stringify({ question }), authParams);
      checkRateLimited(res, 'intelligence-ask');
    });
  } else {
    console.warn('Skipping authenticated endpoints — no token available');
  }

  console.log('=== Smoke Test Complete ===');
}

// ---------------------------------------------------------------------------
// handleSummary
// ---------------------------------------------------------------------------
export function handleSummary(data) {
  const checks = data.root_group?.checks || [];
  const passed = checks.filter((c) => c.passes).length;
  const failed = checks.filter((c) => !c.passes).length;

  const summary = {
    timestamp: new Date().toISOString(),
    test_type: 'smoke-test',
    base_url: BASE_URL,
    total_checks: checks.length,
    checks_passed: passed,
    checks_failed: failed,
    all_passed: failed === 0,
    metrics: {
      total_requests: data.metrics.http_reqs?.values?.count || 0,
      failed_requests: data.metrics.http_req_failed?.values?.rate
        ? (data.metrics.http_req_failed.values.rate * 100).toFixed(2) + '%'
        : 'N/A',
      avg_duration_ms: data.metrics.http_req_duration?.values?.avg?.toFixed(2) || 'N/A',
      p95_duration_ms: data.metrics.http_req_duration?.values['p(95)']?.toFixed(2) || 'N/A',
    },
  };

  return {
    'stdout': JSON.stringify(summary, null, 2),
    'results/smoke-test-summary.json': JSON.stringify(summary, null, 2),
  };
}
