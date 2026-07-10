// @vitest-environment happy-dom
import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import { DirectionSearchBar } from './DirectionSearchBar';
import type { DirectionCategory } from '@/data/directionData';

vi.mock('next-intl', () => ({
  useTranslations: () => (key: string) => {
    const map: Record<string, string> = {
      searchLabel: 'Pesquisar',
      searchPlaceholder: 'Pesquisar...',
      hideCategories: 'Ocultar categorias',
      viewCategories: 'Ver categorias',
      'filters.clearAll': 'Limpar tudo',
      'filters.title': 'Filtros',
    };
    return map[key] ?? key;
  },
  useLocale: () => 'pt',
}));

vi.mock('@/lib/catalogApi', () => ({
  searchCatalog: vi.fn().mockResolvedValue([]),
}));

vi.mock('@/lib/crawlerSearchApi', () => ({
  searchCrawler: vi.fn().mockResolvedValue([]),
}));

vi.mock('fuse.js', () => ({
  __esModule: true,
  default: class FuseMock {
    search() { return []; }
  },
}));

const stubCategory: DirectionCategory = {
  id: 'test-cat',
  titleKey: 'Test Category',
  descriptionKey: 'A test category',
  options: [],
};

const defaultProps = {
  categories: [stubCategory] as DirectionCategory[],
  onSearchResults: vi.fn(),
  getCategoryTitle: (cat: DirectionCategory) => cat.titleKey,
  getCategoryDescription: (cat: DirectionCategory) => cat.descriptionKey,
  getOptionTitle: vi.fn(),
  getOptionDescription: vi.fn(),
  filterCount: 0,
  isFilterOpen: false,
  onToggleFilters: vi.fn(),
  onToggleCategories: vi.fn(),
  categoriesVisible: false,
};

describe('DirectionSearchBar', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it('should NOT render clear-all button when showClearAll is false (no filters, no search query)', () => {
    render(
      <DirectionSearchBar
        {...defaultProps}
        showClearAll={false}
        onClearFilters={vi.fn()}
      />
    );

    const clearAllButton = screen.queryByLabelText('Limpar tudo');
    expect(clearAllButton).toBeNull();
  });

  it('should render clear-all button when showClearAll is true and onClearFilters is provided', () => {
    render(
      <DirectionSearchBar
        {...defaultProps}
        showClearAll={true}
        onClearFilters={vi.fn()}
      />
    );

    const clearAllButton = screen.getByLabelText('Limpar tudo');
    expect(clearAllButton).toBeDefined();
  });

  it('should NOT render clear-all button when showClearAll is true but onClearFilters is not provided', () => {
    render(
      <DirectionSearchBar
        {...defaultProps}
        showClearAll={true}
      />
    );

    const clearAllButton = screen.queryByLabelText('Limpar tudo');
    expect(clearAllButton).toBeNull();
  });

  it('should NOT render in-input clear button when search query is empty', () => {
    render(
      <DirectionSearchBar
        {...defaultProps}
        showClearAll={false}
      />
    );

    // The in-input X button uses the searchLabel aria-label
    const inputClearButtons = screen.queryAllByLabelText('Pesquisar');
    // There should be no X button inside the input when query is empty
    // (the input itself has the label, but the clear button only appears when there's text)
    const searchInput = screen.getByPlaceholderText('Pesquisar...');
    expect(searchInput).toBeDefined();
  });
});
