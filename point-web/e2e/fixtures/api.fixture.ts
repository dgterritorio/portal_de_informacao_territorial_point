import { Page, Route } from '@playwright/test';

/**
 * API route interception helpers for E2E tests.
 *
 * When E2E_LIVE is not set, tests use mocked API responses so they
 * can run without a real backend.  Set E2E_LIVE=1 to hit real services.
 */

/* ── Types ───────────────────────────────────────────────────────── */

export interface MockConfig {
  /** Base path to intercept (e.g. '/api/search') */
  path: string;
  /** HTTP method to match (default: 'GET') */
  method?: string;
  /** JSON body to return */
  body: unknown;
  /** HTTP status code (default: 200) */
  status?: number;
  /** Artificial delay in ms (default: 0) */
  delay?: number;
}

/* ── Helpers ─────────────────────────────────────────────────────── */

/**
 * Register one or more API mocks on a page.
 * Mocks are automatically cleaned up when the page closes.
 */
export async function mockApi(page: Page, mocks: MockConfig[]): Promise<void> {
  for (const mock of mocks) {
    await page.route(
      (url) => {
        const pathname = new URL(url).pathname;
        return pathname.startsWith(mock.path);
      },
      async (route: Route) => {
        if (mock.delay) {
          await new Promise((r) => setTimeout(r, mock.delay));
        }
        await route.fulfill({
          status: mock.status ?? 200,
          contentType: 'application/json',
          body: JSON.stringify(mock.body),
        });
      },
    );
  }
}

/**
 * Remove all route intercepts from a page.
 */
export async function unmockAll(page: Page): Promise<void> {
  await page.unrouteAll({ behavior: 'ignoreErrors' });
}

/* ── Pre-built mock payloads ─────────────────────────────────────── */

/** Mock catalog search results */
export const MOCK_CATALOG_RESULTS = {
  content: [
    {
      id: 1,
      title: 'Plano Diretor Municipal de Lisboa',
      description: 'Instrumento de gestão territorial do município de Lisboa.',
      category: 'PDM',
      sourceSystem: 'SNIT',
      tags: ['ordenamento', 'território', 'lisboa'],
      url: 'https://example.com/pdm-lisboa',
    },
    {
      id: 2,
      title: 'Plano Regional de Ordenamento do Território',
      description: 'Plano regional para o ordenamento do território do Algarve.',
      category: 'PROT',
      sourceSystem: 'SNIT',
      tags: ['ordenamento', 'território', 'algarve'],
      url: 'https://example.com/prot-algarve',
    },
    {
      id: 3,
      title: 'Carta de Perigosidade de Incêndio Rural',
      description: 'Cartografia de perigosidade de incêndio rural para Portugal continental.',
      category: 'Cartografia',
      sourceSystem: 'SNIG',
      tags: ['incêndio', 'risco', 'cartografia'],
      url: 'https://example.com/perigosidade-incendio',
    },
  ],
  totalElements: 3,
  totalPages: 1,
};

/** Mock crawler search results */
export const MOCK_CRAWLER_RESULTS = {
  results: [
    {
      title: 'PDM de Lisboa - Documento completo',
      url: 'https://example.com/pdm-lisboa-doc',
      snippet: 'O Plano Diretor Municipal de Lisboa estabelece as regras...',
      source: 'CM Lisboa',
    },
    {
      title: 'Regulamento do PDM de Sintra',
      url: 'https://example.com/pdm-sintra',
      snippet: 'Regulamento do Plano Diretor Municipal de Sintra...',
      source: 'CM Sintra',
    },
  ],
  total: 2,
};

/** Mock observatorio indicators */
export const MOCK_INDICATORS = {
  indicators: [
    {
      id: 'ind-001',
      name: 'População residente',
      category: 'Demografia',
      unit: 'N.º',
      latestValue: 10300000,
      trend: 'increasing',
    },
    {
      id: 'ind-002',
      name: 'Densidade populacional',
      category: 'Demografia',
      unit: 'hab/km²',
      latestValue: 112,
      trend: 'stable',
    },
    {
      id: 'ind-003',
      name: 'Área florestal',
      category: 'Ambiente',
      unit: 'ha',
      latestValue: 3200000,
      trend: 'decreasing',
    },
    {
      id: 'ind-004',
      name: 'PIB per capita',
      category: 'Economia',
      unit: '€',
      latestValue: 20500,
      trend: 'increasing',
    },
  ],
  total: 4,
};

/** Mock user profile */
export const MOCK_USER_PROFILE = {
  id: 'e2e-test-user',
  username: 'e2e-test-user',
  email: 'e2e-test@example.com',
  firstName: 'Test',
  lastName: 'User',
  roles: ['user'],
};

/** Mock user messages */
export const MOCK_USER_MESSAGES = {
  messages: [
    {
      id: 'msg-001',
      subject: 'Atualização do PDM',
      body: 'O PDM do seu município foi atualizado.',
      read: false,
      createdAt: '2025-01-15T10:00:00Z',
    },
    {
      id: 'msg-002',
      subject: 'Novo indicador disponível',
      body: 'Um novo indicador foi adicionado ao Observatório.',
      read: true,
      createdAt: '2025-01-10T14:30:00Z',
    },
  ],
  total: 2,
};

/** Mock intelligt response */
export const MOCK_INTELLIGT_RESPONSE = {
  municipio: 'ODEMIRA',
  pesquisaOrientada: {
    primeiraComponenteQuestao: 'Obter referência no PDM',
    segundaComponenteQuestao: 'empreendimentos turísticos',
    bookmarks: ['CAPÍTULO II - 15', 'CAPÍTULO III - 42'],
    conteudo: [
      'Parágrafo um|Parágrafo dois|Parágrafo três',
      'Secção A|Secção B|Secção C',
    ],
  },
  hasPdf: true,
};
