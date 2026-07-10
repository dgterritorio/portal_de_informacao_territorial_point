// =============================================================================
// PoInT Load Testing — Production Environment Configuration
// =============================================================================
// This file contains all environment-specific settings for the production
// load tests. Adjust values before running.
//
// Usage: k6 run --env-file config/env.production.js scripts/public-api.js
// =============================================================================

export const BASE_URL = __ENV.BASE_URL || 'https://point.dgterritorio.gov.pt';

// ---------------------------------------------------------------------------
// Keycloak Authentication
// ---------------------------------------------------------------------------
// A dedicated load-test user must exist in the point-frontend realm.
// Create this user in Keycloak before running authenticated tests.
export const AUTH = {
  realm: __ENV.AUTH_REALM || 'point-frontend',
  clientId: __ENV.AUTH_CLIENT_ID || 'point-web',
  tokenUrl: `${BASE_URL}/auth/realms/${__ENV.AUTH_REALM || 'point-frontend'}/protocol/openid-connect/token`,
  username: __ENV.AUTH_USERNAME || 'loadtest-user@dgterritorio.gov.pt',
  password: __ENV.AUTH_PASSWORD || 'CHANGE_ME_LOADTEST_PASSWORD',
};

// ---------------------------------------------------------------------------
// Test Data — Search Terms
// ---------------------------------------------------------------------------
// Portuguese geographic terms for realistic search load
export const SEARCH_TERMS = [
  'lisboa',
  'porto',
  'coimbra',
  'faro',
  'braga',
  'aveiro',
  'leiria',
  'evora',
  'viseu',
  'guarda',
  'territorio',
  'ordenamento',
  'pdm',
  'cartografia',
  'ambiente',
  'urbanismo',
  'mobilidade',
  'agricultura',
  'floresta',
  'recursos hidricos',
];

// ---------------------------------------------------------------------------
// Test Data — Indicator IDs for Observatorio
// ---------------------------------------------------------------------------
export const INDICATOR_IDS = [1, 2, 3, 4, 5, 10, 15, 20];

// ---------------------------------------------------------------------------
// Test Data — CMS Slots
// ---------------------------------------------------------------------------
export const CMS_SLOTS = [
  'homepage-banner',
  'homepage-highlights',
  'footer-links',
];

// ---------------------------------------------------------------------------
// Test Data — CMS Page Slugs
// ---------------------------------------------------------------------------
export const CMS_PAGE_SLUGS = [
  'faq',
  'sobre',
  'contactos',
  'ajuda',
];

// ---------------------------------------------------------------------------
// Test Data — Intelligence Ask Questions
// ---------------------------------------------------------------------------
export const INTELLIGENCE_QUESTIONS = [
  'O que é o PDM?',
  'Quais são os instrumentos de gestão territorial?',
  'Como funciona o ordenamento do território em Portugal?',
];

// ---------------------------------------------------------------------------
// Test Data — IntelliGT Generation Requests
// ---------------------------------------------------------------------------
export const INTELLIGT_REQUESTS = [
  {
    indicatorId: 1,
    year: 2023,
    locationGroup: 'municipio',
    format: 'pdf',
  },
];

// ---------------------------------------------------------------------------
// Locales
// ---------------------------------------------------------------------------
export const LOCALES = ['pt', 'en'];

// ---------------------------------------------------------------------------
// Production Safety — Abort Thresholds
// ---------------------------------------------------------------------------
// If the global error rate exceeds this percentage, the test aborts
// immediately to protect the production environment.
export const ABORT_ERROR_RATE = 0.05; // 5%

// ---------------------------------------------------------------------------
// Logging
// ---------------------------------------------------------------------------
export const LOG_LEVEL = __ENV.LOG_LEVEL || 'info'; // debug | info | warn | error
