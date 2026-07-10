// =============================================================================
// PoInT Load Testing — Frontend Page Loads
// =============================================================================
// Tests full page loads through the Nginx reverse proxy, simulating
// real browser requests for SSR-rendered pages.
//
// Usage:
//   k6 run scripts/frontend-pages.js
//   k6 run --vus 30 --duration 5m scripts/frontend-pages.js
// =============================================================================

import http from 'k6/http';
import { sleep, group } from 'k6';
import { randomIntBetween } from 'https://jslib.k6.io/k6-utils/1.4.0/index.js';
import { BASE_URL, SEARCH_TERMS } from '../config/env.production.js';
import { combinedThresholds } from '../config/thresholds.js';
import { checkPage } from '../helpers/checks.js';

// ---------------------------------------------------------------------------
// Test Configuration
// ---------------------------------------------------------------------------
export const options = {
  // Page loads are heavier (SSR + static assets), so fewer VUs
  stages: [
    { duration: '2m', target: 20 },   // ramp up to 20 VUs
    { duration: '3m', target: 50 },   // ramp up to 50 VUs
    { duration: '3m', target: 50 },   // sustain 50 VUs
    { duration: '2m', target: 0 },    // ramp down
  ],

  thresholds: {
    ...combinedThresholds,
    'http_req_duration{type:page}': ['p(95)<2000', 'p(99)<5000'],
    'http_req_failed': [
      { threshold: 'rate<0.01', abortOnFail: false },
      { threshold: 'rate<0.05', abortOnFail: true },
    ],
  },
};

// ---------------------------------------------------------------------------
// Helper: pick a random search term
// ---------------------------------------------------------------------------
function randomSearchTerm() {
  return SEARCH_TERMS[Math.floor(Math.random() * SEARCH_TERMS.length)];
}

// ---------------------------------------------------------------------------
// Default function — main test entry point
// ---------------------------------------------------------------------------
export default function () {
  const scenario = randomIntBetween(1, 3);

  switch (scenario) {
    case 1:
      homepageLoad();
      break;
    case 2:
      searchPageLoad();
      break;
    case 3:
      backofficePageLoad();
      break;
  }

  // Longer sleep for page loads — real users spend time reading
  sleep(randomIntBetween(3, 10));
}

// ---------------------------------------------------------------------------
// Scenario 1: Homepage Load
// ---------------------------------------------------------------------------
function homepageLoad() {
  group('Homepage', () => {
    // Main page — SSR rendered by Next.js
    const pageRes = http.get(`${BASE_URL}/`, {
      tags: { type: 'page', scenario: 'homepage' },
      headers: {
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'pt-PT,pt;q=0.9,en;q=0.8',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      },
    });
    checkPage(pageRes, 'homepage');

    // Favicon — a reliable static asset to measure static serving performance
    // (Next.js chunk filenames are hashed and unpredictable in production)
    const staticRes = http.get(`${BASE_URL}/favicon.ico`, {
      tags: { type: 'static', scenario: 'homepage-static' },
    });
    if (staticRes.status !== 200 && staticRes.status !== 304) {
      console.debug(`Static asset returned ${staticRes.status}`);
    }
  });
}

// ---------------------------------------------------------------------------
// Scenario 2: Search Results Page
// ---------------------------------------------------------------------------
function searchPageLoad() {
  group('Search Page', () => {
    const term = randomSearchTerm();

    // Search results page with query parameter
    const pageRes = http.get(`${BASE_URL}/?q=${encodeURIComponent(term)}`, {
      tags: { type: 'page', scenario: 'search-page' },
      headers: {
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'pt-PT,pt;q=0.9,en;q=0.8',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      },
    });
    checkPage(pageRes, `search-page-${term}`);
  });
}

// ---------------------------------------------------------------------------
// Scenario 3: Backoffice Login Page
// ---------------------------------------------------------------------------
function backofficePageLoad() {
  group('Backoffice', () => {
    // Backoffice login page — Next.js standalone with basePath
    const pageRes = http.get(`${BASE_URL}/backoffice`, {
      tags: { type: 'page', scenario: 'backoffice' },
      headers: {
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'pt-PT,pt;q=0.9,en;q=0.8',
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      },
    });
    checkPage(pageRes, 'backoffice');
  });
}

// ---------------------------------------------------------------------------
// handleSummary — custom summary output
// ---------------------------------------------------------------------------
export function handleSummary(data) {
  const summary = {
    timestamp: new Date().toISOString(),
    test_type: 'frontend-pages',
    base_url: BASE_URL,
    metrics: {
      total_requests: data.metrics.http_reqs?.values?.count || 0,
      failed_requests: data.metrics.http_req_failed?.values?.rate
        ? (data.metrics.http_req_failed.values.rate * 100).toFixed(2) + '%'
        : 'N/A',
      avg_duration_ms: data.metrics.http_req_duration?.values?.avg?.toFixed(2) || 'N/A',
      p95_duration_ms: data.metrics.http_req_duration?.values['p(95)']?.toFixed(2) || 'N/A',
      p99_duration_ms: data.metrics.http_req_duration?.values['p(99)']?.toFixed(2) || 'N/A',
      max_duration_ms: data.metrics.http_req_duration?.values?.max?.toFixed(2) || 'N/A',
    },
    thresholds_passed: data.root_group?.checks
      ? data.root_group.checks.filter((c) => c.passes).length
      : 0,
    thresholds_failed: data.root_group?.checks
      ? data.root_group.checks.filter((c) => !c.passes).length
      : 0,
  };

  return {
    'stdout': JSON.stringify(summary, null, 2),
    'results/frontend-pages-summary.json': JSON.stringify(summary, null, 2),
  };
}
