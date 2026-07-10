/**
 * Shared test data constants for E2E tests.
 *
 * These values are used across multiple spec files to keep tests
 * consistent and easy to update when the application changes.
 */

/* ── URLs ────────────────────────────────────────────────────────── */

export const PAGES = {
  home: '/',
  observatorio: '/observatorio',
  mapa: '/mapa',
  marcadores: '/marcadores',
  perfil: '/perfil',
  mensagens: '/mensagens',
  ajuda: '/ajuda',
  faq: '/faq',
  categorias: '/categorias',
  snic: '/snic',
  snig: '/snig',
  snit: '/snit',
  smos: '/smos',
  bdnc: '/bdnc',
  intergeopt: '/intergeopt',
  ootu: '/ootu',
  intelligt: '/sistemas/intelligt',
  adminCatalog: '/admin/catalog',
} as const;

/* ── External URLs ──────────────────────────────────────────────── */

export const EXTERNAL_URLS = {
  ootu: 'https://ootu.dgterritorio.gov.pt/',
  snig: 'https://snig.dgterritorio.gov.pt',
  dgterritorio: 'https://www.dgterritorio.gov.pt',
  bdnc: 'https://bndc.dgterritorio.gov.pt',
  mapaspt: 'https://mapaspt.dgterritorio.gov.pt',
} as const;

/* ── Search Queries ──────────────────────────────────────────────── */

export const SEARCH_QUERIES = {
  /** A query that should return catalog results */
  catalog: 'ordenamento do território',
  /** A query that should return crawler results */
  crawler: 'PDM',
  /** A query that should return both catalog and crawler results */
  mixed: 'turismo',
  /** A query expected to return no results */
  noResults: 'xyznonexistent12345',
} as const;

/* ── Observatorio ────────────────────────────────────────────────── */

export const OBSERVATORIO = {
  /** Expected indicator categories */
  categories: ['Ambiente', 'Demografia', 'Economia', 'Território'],
  /** A known indicator name to search for */
  knownIndicator: 'População residente',
} as const;

/* ── Map ─────────────────────────────────────────────────────────── */

export const MAP = {
  /** Default center coordinates (Portugal) */
  defaultCenter: { lat: 39.5, lng: -8.0 },
  defaultZoom: 7,
  /** A known municipality for map search */
  knownMunicipality: 'Lisboa',
} as const;

/* ── Auth ────────────────────────────────────────────────────────── */

export const AUTH = {
  /** Test user credentials (must exist in Keycloak) */
  testUser: {
    username: process.env.E2E_TEST_USER || 'e2e-test-user',
    password: process.env.E2E_TEST_PASS || 'e2e-test-password',
  },
  /** Keycloak realm */
  realm: 'point-frontend',
  /** Keycloak client ID */
  clientId: 'point-web',
} as const;

/* ── Selectors ───────────────────────────────────────────────────── */

export const SELECTORS = {
  /** Main search input on home page */
  searchInput: '[data-testid="direction-search-input"]',
  /** Search input placeholder fallback */
  searchInputFallback: 'input[placeholder*="pesquisar" i], input[placeholder*="search" i]',
  /** Suggest panel container */
  suggestPanel: '[data-testid="suggest-panel"]',
  /** Results container */
  resultsContainer: '[data-testid="results-container"]',
  /** Agora header (top DGT bar) */
  agoraHeader: '[data-testid="agora-header"]',
  /** Agora header point (sticky nav bar) */
  agoraHeaderPoint: '[data-testid="agora-header-point"]',
  /** Footer */
  footer: '[data-testid="footer"]',
  /** Language switcher */
  languageSwitcher: '[data-testid="language-switcher"]',
  /** Feedback button */
  feedbackButton: '[title*="feedback" i], [aria-label*="feedback" i]',
  /** Login button */
  loginButton: '[data-testid="login-button"], a[href*="auth"]',
  /** User info card */
  userInfoCard: '[data-testid="user-info-card"]',
  /** Map container */
  mapContainer: '.leaflet-container',
  /** Observatorio indicator list */
  indicatorList: '[data-testid="indicator-list"]',
  /** Observatorio search input */
  observatorioSearch: '[data-testid="observatorio-search"]',
} as const;

/* ── Timeouts ────────────────────────────────────────────────────── */

export const TIMEOUTS = {
  /** Standard page load */
  page: 10_000,
  /** API response wait */
  api: 15_000,
  /** Map tile loading */
  map: 20_000,
  /** Auth redirect */
  auth: 30_000,
} as const;
