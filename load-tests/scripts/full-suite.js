// =============================================================================
// PoInT Load Testing — Full Suite (Combined)
// =============================================================================
// Runs all test scenarios simultaneously with weighted distribution:
//   - 60% public API traffic (heaviest real-world load)
//   - 25% frontend page loads
//   - 15% authenticated API traffic
//
// Usage:
//   k6 run scripts/full-suite.js
//   k6 run --vus 100 --duration 10m scripts/full-suite.js
// =============================================================================

import http from 'k6/http';
import { sleep, group } from 'k6';
import { randomItem, randomIntBetween } from 'https://jslib.k6.io/k6-utils/1.4.0/index.js';
import {
  BASE_URL, SEARCH_TERMS, INDICATOR_IDS, CMS_SLOTS, CMS_PAGE_SLUGS,
  LOCALES, INTELLIGENCE_QUESTIONS,
} from '../config/env.production.js';
import { combinedThresholds } from '../config/thresholds.js';
import { checkOk, checkJson, checkSearch, checkHealth, checkPage, checkRateLimited } from '../helpers/checks.js';
import { getAuthParams, acquireToken, clearTokenCache } from '../helpers/auth.js';

// ---------------------------------------------------------------------------
// Test Configuration
// ---------------------------------------------------------------------------
export const options = {
  thresholds: {
    ...combinedThresholds,
    'http_req_failed': [
      { threshold: 'rate<0.01', abortOnFail: false },
      { threshold: 'rate<0.05', abortOnFail: true },
    ],
  },

  // Default: average load profile (100 VUs peak)
  stages: [
    { duration: '2m', target: 50 },   // ramp up to 50
    { duration: '3m', target: 100 },  // ramp up to 100
    { duration: '3m', target: 100 },  // sustain 100
    { duration: '2m', target: 0 },    // ramp down
  ],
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
// setup
// ---------------------------------------------------------------------------
export function setup() {
  const token = acquireToken();
  if (!token) {
    console.warn('Auth token NOT acquired — authenticated scenarios will use public fallbacks');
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
// Default function — weighted scenario distribution
// ---------------------------------------------------------------------------
export default function (data) {
  // Weighted random: 60% public API, 25% pages, 15% authenticated
  const roll = Math.random();

  if (roll < 0.60) {
    publicApiScenario();
  } else if (roll < 0.85) {
    frontendPageScenario();
  } else if (data.hasAuth) {
    authenticatedScenario();
  } else {
    // Fallback to public if no auth token
    publicApiScenario();
  }

  sleep(randomIntBetween(1, 5));
}

// ---------------------------------------------------------------------------
// Public API Scenario (60% of traffic)
// ---------------------------------------------------------------------------
function publicApiScenario() {
  const subScenario = randomIntBetween(1, 5);
  const locale = randomItem(LOCALES);
  const term = randomItem(SEARCH_TERMS);
  const indicatorId = 2613;

  switch (subScenario) {
    case 1: // Catalog
      group('Catalog', () => {
        const searchRes = http.get(url('/api/catalog/search', { q: term, page: 0, size: 10 }), { tags: { type: 'search', scenario: 'catalog' } });
        checkSearch(searchRes, 'catalog-search');
        const filterRes = http.get(url('/api/catalog/filters/temas'), { tags: { type: 'api', scenario: 'catalog' } });
        checkJson(filterRes, 'catalog-filters');
      });
      break;
    case 2: // OGC
      group('OGC', () => {
        const searchRes = http.get(url('/api/ogc/search', { q: term, limit: 10 }), { tags: { type: 'search', scenario: 'ogc' } });
        checkSearch(searchRes, 'ogc-search');
        const catRes = http.get(url('/api/ogc/categories'), { tags: { type: 'api', scenario: 'ogc' } });
        checkJson(catRes, 'ogc-categories');
      });
      break;
    case 3: // Observatorio
      group('Observatorio', () => {
        const indRes = http.get(url('/api/observatorio/indicators'), { tags: { type: 'api', scenario: 'obs' } });
        checkJson(indRes, 'observatorio-indicators');
      });
      break;
    case 5: // RNDG + Health
      group('RNDG', () => {
        const entriesRes = http.get(url('/api/v1/rndg/entries', { page: 0, size: 10 }), { tags: { type: 'api', scenario: 'rndg' } });
        checkJson(entriesRes, 'rndg-entries');
        const healthRes = http.get(url('/api/ogc/health'), { tags: { type: 'api', scenario: 'health' } });
        checkHealth(healthRes, 'ogc-health');
      });
      break;
  }
}

// ---------------------------------------------------------------------------
// Frontend Page Scenario (25% of traffic)
// ---------------------------------------------------------------------------
function frontendPageScenario() {
  const subScenario = randomIntBetween(1, 3);

  const headers = {
    'Accept': 'text/html,application/xhtml+xml',
    'Accept-Language': 'pt-PT,pt;q=0.9',
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
  };

  switch (subScenario) {
    case 1:
      group('Homepage', () => {
        const res = http.get(`${BASE_URL}/`, { tags: { type: 'page', scenario: 'homepage' }, headers });
        checkPage(res, 'homepage');
      });
      break;
    case 2:
      group('Search Page', () => {
        const term = randomItem(SEARCH_TERMS);
        const res = http.get(`${BASE_URL}/?q=${encodeURIComponent(term)}`, { tags: { type: 'page', scenario: 'search' }, headers });
        checkPage(res, `search-page-${term}`);
      });
      break;
    case 3:
      group('Backoffice', () => {
        const res = http.get(`${BASE_URL}/backoffice`, { tags: { type: 'page', scenario: 'backoffice' }, headers });
        checkPage(res, 'backoffice');
      });
      break;
  }
}

// ---------------------------------------------------------------------------
// Authenticated Scenario (15% of traffic)
// ---------------------------------------------------------------------------
function authenticatedScenario() {
  const subScenario = randomIntBetween(1, 3);
  const params = getAuthParams({ type: 'api' });

  switch (subScenario) {
    case 1: // Profile + Alerts
      group('Auth-Profile', () => {
        const profileRes = http.get(url('/api/user/profile'), params);
        checkJson(profileRes, 'user-profile');
        const alertsRes = http.get(url('/api/v1/alerts'), params);
        checkJson(alertsRes, 'user-alerts');
      });
      break;
    case 2: // Messages
      group('Auth-Messages', () => {
        const messagesRes = http.get(url('/api/user/messages'), params);
        checkJson(messagesRes, 'user-messages');
        const unreadRes = http.get(url('/api/user/messages/unread-count'), params);
        checkJson(unreadRes, 'unread-count');
      });
      break;
    case 3: // Intelligence (rate-limited)
      group('Auth-Intelligence', () => {
        params.headers['Content-Type'] = 'application/json';
        const question = randomItem(INTELLIGENCE_QUESTIONS);
        const askRes = http.post(url('/api/intelligence/ask'), JSON.stringify({ question }), params);
        checkRateLimited(askRes, 'intelligence-ask');
      });
      break;
  }
}

// ---------------------------------------------------------------------------
// handleSummary
// ---------------------------------------------------------------------------
export function handleSummary(data) {
  const summary = {
    timestamp: new Date().toISOString(),
    test_type: 'full-suite',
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
    'results/full-suite-summary.json': JSON.stringify(summary, null, 2),
  };
}
