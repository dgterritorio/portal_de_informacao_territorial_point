// =============================================================================
// PoInT Load Testing — Authenticated API Endpoints
// =============================================================================
// Tests API endpoints that require a valid Keycloak access token.
// Requires a load-test user in the point-frontend realm.
//
// Usage:
//   k6 run scripts/authenticated-api.js
//   k6 run --vus 20 --duration 5m scripts/authenticated-api.js
//   k6 run --env AUTH_USERNAME=loadtest-user@dgterritorio.gov.pt --env AUTH_PASSWORD=xxx scripts/authenticated-api.js
// =============================================================================

import http from 'k6/http';
import { sleep, group } from 'k6';
import { randomItem, randomIntBetween } from 'https://jslib.k6.io/k6-utils/1.4.0/index.js';
import { BASE_URL, INTELLIGENCE_QUESTIONS, INTELLIGT_REQUESTS } from '../config/env.production.js';
import { combinedThresholds } from '../config/thresholds.js';
import { getAuthParams, acquireToken, clearTokenCache } from '../helpers/auth.js';
import { checkOk, checkJson, checkRateLimited } from '../helpers/checks.js';

// ---------------------------------------------------------------------------
// Test Configuration
// ---------------------------------------------------------------------------
export const options = {
  // Authenticated tests use fewer VUs since they represent logged-in users
  // (typically a smaller fraction of total traffic)
  stages: [
    { duration: '1m', target: 10 },   // ramp up to 10 VUs
    { duration: '2m', target: 30 },   // ramp up to 30 VUs
    { duration: '3m', target: 30 },   // sustain 30 VUs
    { duration: '1m', target: 0 },    // ramp down
  ],

  thresholds: {
    ...combinedThresholds,
    'http_req_failed': [
      { threshold: 'rate<0.01', abortOnFail: false },
      { threshold: 'rate<0.05', abortOnFail: true },
    ],
  },
};

// ---------------------------------------------------------------------------
// Helper: build URL with query params
// ---------------------------------------------------------------------------
function url(path, params = {}) {
  const qs = Object.entries(params)
    .filter(([, v]) => v !== undefined && v !== null)
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v)}`)
    .join('&');
  return qs ? `${BASE_URL}${path}?${qs}` : `${BASE_URL}${path}`;
}

// ---------------------------------------------------------------------------
// setup — validate that credentials work before starting the test
// ---------------------------------------------------------------------------
export function setup() {
  const token = acquireToken();
  if (!token) {
    throw new Error('Failed to acquire Keycloak token. Check AUTH_USERNAME and AUTH_PASSWORD.');
  }
  console.log('Authenticated test setup complete — credentials validated, token acquired');
  // Token is cached in auth.js; VUs will use getAuthParams() which calls acquireToken()
  // internally and reuses the cached token until near expiry.
  return { hasAuth: true };
}

// ---------------------------------------------------------------------------
// teardown — clear token cache
// ---------------------------------------------------------------------------
export function teardown() {
  clearTokenCache();
}

// ---------------------------------------------------------------------------
// Default function — main test entry point
// ---------------------------------------------------------------------------
export default function () {
  const scenario = randomIntBetween(1, 4);

  switch (scenario) {
    case 1:
      userProfileFlow();
      break;
    case 2:
      alertsAndMessagesFlow();
      break;
    case 3:
      intelligenceFlow();
      break;
    case 4:
      feedbackAndHistoryFlow();
      break;
  }

  sleep(randomIntBetween(2, 6));
}

// ---------------------------------------------------------------------------
// Scenario 1: User Profile
// ---------------------------------------------------------------------------
function userProfileFlow() {
  group('User Profile', () => {
    const params = getAuthParams({ type: 'api', scenario: 'user-profile' });

    const profileRes = http.get(url('/api/user/profile'), params);
    checkJson(profileRes, 'user-profile');
  });
}

// ---------------------------------------------------------------------------
// Scenario 2: Alerts & Messages
// ---------------------------------------------------------------------------
function alertsAndMessagesFlow() {
  group('Alerts & Messages', () => {
    const params = getAuthParams({ type: 'api', scenario: 'alerts-messages' });

    // User alerts list
    const alertsRes = http.get(url('/api/v1/alerts'), params);
    checkJson(alertsRes, 'user-alerts');

    // User messages
    const messagesRes = http.get(url('/api/user/messages'), params);
    checkJson(messagesRes, 'user-messages');

    // Unread count
    const unreadRes = http.get(url('/api/user/messages/unread-count'), params);
    checkJson(unreadRes, 'unread-count');
  });
}

// ---------------------------------------------------------------------------
// Scenario 3: Intelligence (AI) — rate-limited endpoint
// ---------------------------------------------------------------------------
function intelligenceFlow() {
  group('Intelligence', () => {
    const params = getAuthParams({ type: 'api', scenario: 'intelligence' });
    params.headers['Content-Type'] = 'application/json';

    // Intelligence ask — rate-limited at 6 req/min/IP with burst of 2
    // We use a small subset of VUs for this and expect possible 429s
    const question = randomItem(INTELLIGENCE_QUESTIONS);
    const askRes = http.post(
      url('/api/intelligence/ask'),
      JSON.stringify({ question }),
      params
    );
    checkRateLimited(askRes, 'intelligence-ask');

    // IntelliGT health (lightweight, no auth needed but included for completeness)
    const healthRes = http.get(
      url('/api/intelligt/health'),
      { tags: { type: 'api', scenario: 'intelligt-health' } }
    );
    checkOk(healthRes, 'intelligt-health');
  });
}

// ---------------------------------------------------------------------------
// Scenario 4: Feedback & Search History
// ---------------------------------------------------------------------------
function feedbackAndHistoryFlow() {
  group('Feedback & History', () => {
    const params = getAuthParams({ type: 'api', scenario: 'feedback-history' });

    // Search history
    const historyRes = http.get(url('/api/user/search-history'), params);
    checkJson(historyRes, 'search-history');

    // Search history count
    const countRes = http.get(url('/api/user/search-history/count'), params);
    checkJson(countRes, 'search-history-count');
  });
}

// ---------------------------------------------------------------------------
// handleSummary — custom summary output
// ---------------------------------------------------------------------------
export function handleSummary(data) {
  const summary = {
    timestamp: new Date().toISOString(),
    test_type: 'authenticated-api',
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
    'results/authenticated-api-summary.json': JSON.stringify(summary, null, 2),
  };
}
