// =============================================================================
// PoInT Load Testing — Public API Endpoints
// =============================================================================
// Tests all unauthenticated API endpoints that represent the heaviest
// traffic from anonymous citizens and search engines.
//
// Usage:
//   k6 run scripts/public-api.js
//   k6 run --vus 50 --duration 5m scripts/public-api.js
//   k6 run --env-file config/env.production.js scripts/public-api.js
// =============================================================================

import http from 'k6/http';
import { sleep, group } from 'k6';
import { randomItem, randomIntBetween } from 'https://jslib.k6.io/k6-utils/1.4.0/index.js';
import { BASE_URL, SEARCH_TERMS, INDICATOR_IDS, CMS_SLOTS, CMS_PAGE_SLUGS, LOCALES } from '../config/env.production.js';
import { combinedThresholds } from '../config/thresholds.js';
import { checkOk, checkJson, checkSearch, checkHealth } from '../helpers/checks.js';

// ---------------------------------------------------------------------------
// Test Configuration
// ---------------------------------------------------------------------------
export const options = {
  // Default stages — override with CLI flags for custom profiles
  stages: [
    { duration: '2m', target: 50 },   // ramp up to 50 VUs
    { duration: '3m', target: 100 },  // ramp up to 100 VUs
    { duration: '3m', target: 100 },  // sustain 100 VUs
    { duration: '2m', target: 0 },    // ramp down
  ],

  // Abort if error rate exceeds 5% (production safety)
  thresholds: {
    ...combinedThresholds,
    'http_req_failed': [
      { threshold: 'rate<0.01', abortOnFail: false },  // warn at 1%
      { threshold: 'rate<0.05', abortOnFail: true },   // abort at 5%
    ],
  },
};

// ---------------------------------------------------------------------------
// Helper: pick a random locale
// ---------------------------------------------------------------------------
function randomLocale() {
  return randomItem(LOCALES);
}

// ---------------------------------------------------------------------------
// Helper: pick a random search term
// ---------------------------------------------------------------------------
function randomSearchTerm() {
  return randomItem(SEARCH_TERMS);
}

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
// Default function — main test entry point
// ---------------------------------------------------------------------------
export default function () {
  // Each VU randomly picks one scenario group per iteration
  const scenario = randomIntBetween(1, 5);

  switch (scenario) {
    case 1:
      catalogFlow();
      break;
    case 2:
      ogcSearchFlow();
      break;
    case 3:
      observatorioFlow();
      break;
    case 4:
      cmsAndNavigationFlow();
      break;
    case 5:
      rndgAndHealthFlow();
      break;
  }

  // Random sleep between iterations to simulate real user pacing
  sleep(randomIntBetween(1, 5));
}

// ---------------------------------------------------------------------------
// Scenario 1: Catalog Search Flow
// ---------------------------------------------------------------------------
function catalogFlow() {
  group('Catalog Search', () => {
    // Search with query
    const searchRes = http.get(
      url('/api/catalog/search', { q: randomSearchTerm(), page: 0, size: 10 }),
      { tags: { type: 'api', scenario: 'catalog-search' } }
    );
    checkSearch(searchRes, 'catalog-search');

    // Load filter vocabularies
    const filters = ['temas', 'tipos-conteudo', 'sistemas-fonte', 'publicos-alvo', 'ambitos-territoriais'];
    const filter = randomItem(filters);
    const filterRes = http.get(
      url(`/api/catalog/filters/${filter}`),
      { tags: { type: 'api', scenario: 'catalog-filters' } }
    );
    checkJson(filterRes, `catalog-filter-${filter}`);
  });
}

// ---------------------------------------------------------------------------
// Scenario 2: OGC Geographic Search Flow
// ---------------------------------------------------------------------------
function ogcSearchFlow() {
  group('OGC Search', () => {
    // Geographic search
    const searchRes = http.get(
      url('/api/ogc/search', { q: randomSearchTerm(), limit: 10 }),
      { tags: { type: 'search', scenario: 'ogc-search' } }
    );
    checkSearch(searchRes, 'ogc-search');

    // Point-based search
    const pointRes = http.get(
      url('/api/ogc/point-search', { q: randomSearchTerm() }),
      { tags: { type: 'search', scenario: 'ogc-point-search' } }
    );
    checkSearch(pointRes, 'ogc-point-search');

    // Categories
    const catRes = http.get(
      url('/api/ogc/categories'),
      { tags: { type: 'api', scenario: 'ogc-categories' } }
    );
    checkJson(catRes, 'ogc-categories');
  });
}

// ---------------------------------------------------------------------------
// Scenario 3: Observatorio Indicators Flow
// ---------------------------------------------------------------------------
function observatorioFlow() {
  group('Observatorio', () => {
    // List indicators
    const indicatorsRes = http.get(
      url('/api/observatorio/indicators', { cube: 'DadosEstatisticos' }),
      { tags: { type: 'api', scenario: 'observatorio-indicators' } }
    );
    checkJson(indicatorsRes, 'observatorio-indicators');

    // Get aggregate for a random indicator
    const indicatorId = randomItem(INDICATOR_IDS);
    const aggregateRes = http.get(
      url(`/api/observatorio/indicators/${indicatorId}/aggregate`, { year: 2023 }),
      { tags: { type: 'api', scenario: 'observatorio-aggregate' } }
    );
    checkJson(aggregateRes, `observatorio-aggregate-${indicatorId}`);

    // Get indicator info
    const infoRes = http.get(
      url(`/api/observatorio/indicators/${indicatorId}/info`),
      { tags: { type: 'api', scenario: 'observatorio-info' } }
    );
    checkJson(infoRes, `observatorio-info-${indicatorId}`);
  });
}

// ---------------------------------------------------------------------------
// Scenario 4: CMS Content & Navigation Flow
// ---------------------------------------------------------------------------
function cmsAndNavigationFlow() {
  group('CMS & Navigation', () => {
    const locale = randomLocale();

    // CMS slot content
    const slot = randomItem(CMS_SLOTS);
    const slotRes = http.get(
      url(`/api/cms/content/${slot}`, { locale }),
      { tags: { type: 'api', scenario: 'cms-content' } }
    );
    checkJson(slotRes, `cms-content-${slot}`);

    // CMS page by slug
    const slug = randomItem(CMS_PAGE_SLUGS);
    const pageRes = http.get(
      url('/api/cms/pages/by-path', { slug }),
      { tags: { type: 'api', scenario: 'cms-page' } }
    );
    checkJson(pageRes, `cms-page-${slug}`);

    // DGT navigation
    const navRes = http.get(
      url('/api/dgt/navigation', { locale }),
      { tags: { type: 'api', scenario: 'dgt-navigation' } }
    );
    checkJson(navRes, 'dgt-navigation');

    // Info systems
    const infoRes = http.get(
      url('/api/info-systems'),
      { tags: { type: 'api', scenario: 'info-systems' } }
    );
    checkJson(infoRes, 'info-systems');
  });
}

// ---------------------------------------------------------------------------
// Scenario 5: RNDG Catalog & Health Checks
// ---------------------------------------------------------------------------
function rndgAndHealthFlow() {
  group('RNDG & Health', () => {
    // RNDG entries
    const entriesRes = http.get(
      url('/api/v1/rndg/entries', { page: 0, size: 10 }),
      { tags: { type: 'api', scenario: 'rndg-entries' } }
    );
    checkJson(entriesRes, 'rndg-entries');

    // RNDG facets
    const facetsRes = http.get(
      url('/api/v1/rndg/facets'),
      { tags: { type: 'api', scenario: 'rndg-facets' } }
    );
    checkJson(facetsRes, 'rndg-facets');

    // Health checks
    const ogcHealthRes = http.get(
      url('/api/ogc/health'),
      { tags: { type: 'api', scenario: 'health-ogc' } }
    );
    checkHealth(ogcHealthRes, 'health-ogc');

    const intelligtHealthRes = http.get(
      url('/api/intelligt/health'),
      { tags: { type: 'api', scenario: 'health-intelligt' } }
    );
    checkHealth(intelligtHealthRes, 'health-intelligt');
  });
}

// ---------------------------------------------------------------------------
// handleSummary — custom summary output
// ---------------------------------------------------------------------------
export function handleSummary(data) {
  const summary = {
    timestamp: new Date().toISOString(),
    test_type: 'public-api',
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
    'results/public-api-summary.json': JSON.stringify(summary, null, 2),
  };
}
