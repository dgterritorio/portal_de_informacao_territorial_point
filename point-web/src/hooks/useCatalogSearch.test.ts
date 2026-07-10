// @vitest-environment happy-dom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useCatalogSearch } from './useCatalogSearch';
import type { RichCatalogEntry, CatalogVocabularyDto } from '@/lib/catalogApi';
import type { DirectionCategory } from '@/data/directionData';

// ---------------------------------------------------------------------------
// Mocks
// ---------------------------------------------------------------------------

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => key,
  useLocale: () => 'pt',
}));

vi.mock('@/lib/analytics', () => ({
  trackEvent: vi.fn(),
}));

vi.mock('@/lib/catalogApi', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/catalogApi')>();
  return {
    ...actual,
    getCatalogEntries: vi.fn(),
    getCatalogLabels: vi.fn(),
    getFilterTemas: vi.fn(),
    getFilterTiposConteudo: vi.fn(),
    getFilterSistemasFonte: vi.fn(),
    getFilterPublicosAlvo: vi.fn(),
    getFilterAmbitosTerritoriais: vi.fn(),
  };
});

vi.mock('@/lib/crawlerSearchApi', () => ({
  searchCrawler: vi.fn(),
}));

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function createEntry(overrides: Partial<RichCatalogEntry> = {}): RichCatalogEntry {
  return {
    id: 1,
    titulo: 'Test Entry',
    descricaoCurta: 'A test entry',
    persona: 'ALL',
    estadoEntrada: 'Ativo',
    displayOrder: 1,
    language: 'pt',
    featuredOnHome: false,
    ...overrides,
  };
}

function createCategory(
  overrides: Partial<DirectionCategory> = {},
): DirectionCategory {
  return {
    id: 'catalog-tipo-PLATAFORMA',
    titleKey: 'Plataforma',
    descriptionKey: 'Plataforma',
    options: [],
    ...overrides,
  };
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('useCatalogSearch', () => {
  beforeEach(async () => {
    const { getCatalogEntries, getCatalogLabels, getFilterTemas,
      getFilterTiposConteudo, getFilterSistemasFonte, getFilterPublicosAlvo,
      getFilterAmbitosTerritoriais } = await import('@/lib/catalogApi');

    // Default: empty results so the hook starts in a clean idle state.
    vi.mocked(getCatalogEntries).mockResolvedValue([]);
    vi.mocked(getCatalogLabels).mockResolvedValue([]);
    vi.mocked(getFilterTemas).mockResolvedValue([]);
    vi.mocked(getFilterTiposConteudo).mockResolvedValue([] as CatalogVocabularyDto[]);
    vi.mocked(getFilterSistemasFonte).mockResolvedValue([]);
    vi.mocked(getFilterPublicosAlvo).mockResolvedValue([]);
    vi.mocked(getFilterAmbitosTerritoriais).mockResolvedValue([]);
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('handleCategoryClick', () => {
    it('populates filteredResultsByTab with category entries even when searchQuery is empty', async () => {
      // Two entries that belong to the "Plataforma" category.
      const entryA = createEntry({
        id: 10,
        catalogId: 'CAT-010',
        titulo: 'SNIG',
        tipoRecurso: 'Plataforma',
      });
      const entryB = createEntry({
        id: 11,
        catalogId: 'CAT-011',
        titulo: 'Carta de Solo',
        tipoRecurso: 'Plataforma',
      });

      const { getCatalogEntries } = await import('@/lib/catalogApi');
      vi.mocked(getCatalogEntries).mockResolvedValue([entryA, entryB]);

      const { result } = renderHook(() => useCatalogSearch());

      // Wait for the initial catalog fetch effect to populate catalogEntries.
      await act(async () => {
        // Allow the async getCatalogEntries promise to resolve.
        await Promise.resolve();
        await Promise.resolve();
      });

      // Build a category whose option ids match the catalog entries.
      const category = createCategory({
        options: [
          {
            id: 'catalog-CAT-010',
            titleKey: 'SNIG',
            descriptionKey: '',
            url: '',
            external: true,
          },
          {
            id: 'catalog-CAT-011',
            titleKey: 'Carta de Solo',
            descriptionKey: '',
            url: '',
            external: true,
          },
        ],
      });

      // Simulate the user clicking a category pill.
      act(() => {
        result.current.handleCategoryClick(category);
      });

      // The hook should now be in expanded view with no search query.
      expect(result.current.viewMode).toBe('expanded');
      expect(result.current.searchQuery).toBe('');

      // The key assertion: results must NOT be empty.
      expect(result.current.filteredResultsByTab.length).toBe(2);
      expect(result.current.tabCounts.todos).toBe(2);
    });

    it('returns empty results when no category is clicked and no query is typed', async () => {
      const { result } = renderHook(() => useCatalogSearch());

      await act(async () => {
        await Promise.resolve();
        await Promise.resolve();
      });

      expect(result.current.searchQuery).toBe('');
      expect(result.current.viewMode).toBe('idle');
      expect(result.current.filteredResultsByTab).toEqual([]);
    });
  });
});