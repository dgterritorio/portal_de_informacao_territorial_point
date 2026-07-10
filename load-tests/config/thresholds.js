// =============================================================================
// PoInT Load Testing — Shared Threshold Definitions
// =============================================================================
// These thresholds define pass/fail criteria for all test scripts.
// Import and spread into your test options.
// =============================================================================

// ---------------------------------------------------------------------------
// Global thresholds — applied to all HTTP requests
// ---------------------------------------------------------------------------
export const globalThresholds = {
  // 95% of all requests must complete within 800ms, 99% within 2000ms
  'http_req_duration{expected_response:true}': ['p(95)<800', 'p(99)<2000'],

  // Error rate must stay below 1%
  'http_req_failed': ['rate<0.01'],

  // No more than 5% of requests can be 429 (rate-limited)
  'http_req_failed{status:429}': ['rate<0.05'],
};

// ---------------------------------------------------------------------------
// API-specific thresholds — tighter for backend endpoints
// ---------------------------------------------------------------------------
export const apiThresholds = {
  // API endpoints: p95 < 500ms
  'http_req_duration{type:api}': ['p(95)<500'],

  // Search endpoints: p95 < 1000ms, p99 < 3000ms
  'http_req_duration{type:search}': ['p(95)<1000', 'p(99)<3000'],
};

// ---------------------------------------------------------------------------
// Page load thresholds — more lenient for full SSR pages
// ---------------------------------------------------------------------------
export const pageThresholds = {
  // Page loads: p95 < 2000ms, p99 < 5000ms
  'http_req_duration{type:page}': ['p(95)<2000', 'p(99)<5000'],
};

// ---------------------------------------------------------------------------
// Combined thresholds for full-suite tests
// ---------------------------------------------------------------------------
export const combinedThresholds = {
  ...globalThresholds,
  ...apiThresholds,
  ...pageThresholds,
};

// ---------------------------------------------------------------------------
// Smoke test thresholds — relaxed, just checking for errors
// ---------------------------------------------------------------------------
export const smokeThresholds = {
  'http_req_failed': ['rate<0.05'], // 5% error rate allowed in smoke
  'http_req_duration': ['p(95)<5000'], // 5s allowed in smoke
};
