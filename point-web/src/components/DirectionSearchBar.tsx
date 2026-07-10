import React, { useState, useEffect, useMemo, useCallback, useImperativeHandle, forwardRef } from 'react';
import { useTranslations, useLocale } from 'next-intl';
import Fuse from 'fuse.js';
import { DirectionCategory, DirectionOption } from '@/data/directionData';
import { searchCatalog, CatalogEntry, Persona, Category } from '@/lib/catalogApi';
import { searchCrawler, CrawlerSearchResult } from '@/lib/crawlerSearchApi';

interface SearchableItem {
  type: 'category' | 'option';
  category: DirectionCategory;
  option?: DirectionOption;
  categoryTitle: string;
  categoryDescription: string;
  optionTitle?: string;
  optionDescription?: string;
  searchText: string;
  // Catalog metadata for filtering
  catalogPersona?: Persona;
  catalogCategory?: Category;
  catalogLabel?: string;
}

/** Catalog metadata map: maps category/option IDs to their catalog metadata */
export interface CatalogMetaMap {
  [id: string]: {
    persona?: Persona;
    category?: Category;
    label?: string;
  };
}

interface DirectionSearchBarProps {
  categories: DirectionCategory[];
  onSearchResults: (results: SearchableItem[]) => void;
  onCatalogResults?: (results: CatalogEntry[]) => void;
  onCrawlerResults?: (results: CrawlerSearchResult[], query?: string) => void;
  getCategoryTitle: (category: DirectionCategory) => string;
  getCategoryDescription: (category: DirectionCategory) => string;
  getOptionTitle: (option: DirectionOption) => string;
  getOptionDescription: (option: DirectionOption) => string;
  // Catalog metadata for filtering local search results
  catalogMetaMap?: CatalogMetaMap;
  // Filter UI props (count + toggle only — panel is rendered by parent)
  filterCount: number;
  isFilterOpen: boolean;
  onToggleFilters: () => void;
  onClearFilters?: () => void;
  showClearAll?: boolean;
  // Category cloud toggle
  categoriesVisible: boolean;
  onToggleCategories: () => void;
  // Notify parent of query changes (used by useCatalogSearch to drive viewMode)
  onQueryChange?: (q: string) => void;
  // Full reset — called by the X button to return to initial state (distinct from onQueryChange)
  onClear?: () => void;
}

export interface DirectionSearchBarHandle {
  clear: () => void;
}

export const DirectionSearchBar = forwardRef<DirectionSearchBarHandle, DirectionSearchBarProps>(({
  categories,
  onSearchResults,
  onCatalogResults,
  onCrawlerResults,
  getCategoryTitle,
  getCategoryDescription,
  getOptionTitle,
  getOptionDescription,
  catalogMetaMap,
  filterCount,
  isFilterOpen,
  onToggleFilters,
  onClearFilters,
  showClearAll,
  categoriesVisible,
  onToggleCategories,
  onQueryChange,
  onClear,
}, ref) => {
  const t = useTranslations('direction');
  const locale = useLocale();
  const [searchQuery, setSearchQuery] = useState('');
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [crawlerLoading, setCrawlerLoading] = useState(false);

  // Build searchable items with translated content and catalog metadata
  const searchableItems = useMemo(() => {
    const items: SearchableItem[] = [];

    categories.forEach((category) => {
      const categoryTitle = getCategoryTitle(category);
      const categoryDescription = getCategoryDescription(category);
      const categoryMeta = catalogMetaMap?.[category.id];

      // Add category itself
      items.push({
        type: 'category',
        category,
        categoryTitle,
        categoryDescription,
        searchText: `${categoryTitle} ${categoryDescription}`,
        catalogPersona: categoryMeta?.persona,
        catalogCategory: categoryMeta?.category,
        catalogLabel: categoryMeta?.label,
      });

      // Add all options within the category
      category.options.forEach((option) => {
        const optionTitle = getOptionTitle(option);
        const optionDescription = getOptionDescription(option);
        const optionMeta = catalogMetaMap?.[option.id] || categoryMeta;

        items.push({
          type: 'option',
          category,
          option,
          categoryTitle,
          categoryDescription,
          optionTitle,
          optionDescription,
          searchText: `${categoryTitle} ${categoryDescription} ${optionTitle} ${optionDescription}`,
          catalogPersona: optionMeta?.persona,
          catalogCategory: optionMeta?.category,
          catalogLabel: optionMeta?.label,
        });
      });
    });

    return items;
  }, [categories, getCategoryTitle, getCategoryDescription, getOptionTitle, getOptionDescription, catalogMetaMap]);

  // Configure Fuse.js for fuzzy search
  const fuse = useMemo(() => {
    return new Fuse(searchableItems, {
      keys: [
        { name: 'categoryTitle', weight: 2 },
        { name: 'categoryDescription', weight: 1 },
        { name: 'optionTitle', weight: 2.5 },
        { name: 'optionDescription', weight: 1.5 },
      ],
      threshold: 0.3, // 0 = exact match, 1 = match anything — lowered from 0.4 to reduce irrelevant matches
      includeScore: true,
      minMatchCharLength: 2,
      ignoreLocation: true,
    });
  }, [searchableItems]);

  // Perform catalog search
  const performCatalogSearch = useCallback(async (query: string) => {
    if (!onCatalogResults || query.trim().length < 2) {
      onCatalogResults?.([]);
      return;
    }

    setCatalogLoading(true);
    try {
      const catalogResults = await searchCatalog(query, locale);
      onCatalogResults(catalogResults);
    } catch (error) {
      console.error('Catalog search error:', error);
      onCatalogResults([]);
    } finally {
      setCatalogLoading(false);
    }
  }, [onCatalogResults, locale]);

  // Perform crawler semantic search
  const performCrawlerSearch = useCallback(async (query: string) => {
    if (!onCrawlerResults || query.trim().length < 2) {
      onCrawlerResults?.([]);
      return;
    }

    setCrawlerLoading(true);
    try {
      const crawlerResults = await searchCrawler(query, 5);
      onCrawlerResults(crawlerResults, query);
    } catch (error) {
      console.error('Crawler search error:', error);
      onCrawlerResults([]);
    } finally {
      setCrawlerLoading(false);
    }
  }, [onCrawlerResults]);

  // Perform local search when query changes
  useEffect(() => {
    if (searchQuery.trim().length === 0) {
      onSearchResults([]);
      onCatalogResults?.([]);
      onCrawlerResults?.([]);
      return;
    }

    // Local fuzzy search (instant) — filter out poor matches.
    // Fuse.js score 0 = perfect match, 1 = no match.  With threshold 0.3 the
    // library already discards scores > 0.3, but we also drop anything above
    // 0.3 to keep only high-quality matches for the suggest panel.
    const results = fuse.search(searchQuery);
    const items = results
      .filter((result) => result.score == null || result.score <= 0.3)
      .map((result) => result.item);
    onSearchResults(items);

    // Remote searches — debounced 300 ms, run in parallel
    const timeoutId = setTimeout(() => {
      performCatalogSearch(searchQuery);
      performCrawlerSearch(searchQuery);
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [searchQuery, fuse, onSearchResults, performCatalogSearch, performCrawlerSearch, onCatalogResults, onCrawlerResults]);

  const handleClear = useCallback(() => {
    setSearchQuery('');
    if (onClear) {
      onClear();
    } else {
      onQueryChange?.('');
      onSearchResults([]);
      onCatalogResults?.([]);
      onCrawlerResults?.([]);
    }
  }, [onClear, onQueryChange, onSearchResults, onCatalogResults, onCrawlerResults]);

  useImperativeHandle(ref, () => ({ clear: handleClear }), [handleClear]);

  return (
    <div className="w-full max-w-3xl mx-auto mb-8">
      <label htmlFor="direction-search-input" className="sr-only">
        {t('searchLabel')}
      </label>
      <div className="rounded-full bg-white/15 backdrop-blur-xl shadow-[0_8px_32px_rgba(0,0,0,0.15)] p-1.5">
        <div className="flex items-center bg-white rounded-full pl-1.5 pr-1.5 py-1.5 gap-2">
          {/* Category cloud toggle — invisible while searching, space preserved */}
          <button
            type="button"
            className={`cat-toggle-btn${searchQuery ? ' invisible' : ''}`}
            aria-expanded={categoriesVisible}
            aria-controls="cat-cloud-wrapper"
            aria-label={categoriesVisible ? t('hideCategories') : t('viewCategories')}
            title={categoriesVisible ? t('hideCategories') : t('viewCategories')}
            onClick={onToggleCategories}
            tabIndex={searchQuery ? -1 : undefined}
          >
            <svg className="w-[18px] h-[18px]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zm10 0a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zm10 0a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
            </svg>
          </button>

          {/* Input + Clear */}
          <div className="relative flex-1 min-w-0">
            <input
              id="direction-search-input"
              data-testid="direction-search-input"
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                onQueryChange?.(e.target.value);
              }}
              placeholder={t('searchPlaceholder')}
              aria-label={t('searchLabel')}
              className="w-full pl-2 pr-8 py-2 text-sm bg-transparent outline-none text-gray-700 placeholder-gray-400"
            />
            {searchQuery && (
              <button
                onClick={handleClear}
                className="absolute right-1 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                aria-label={t('searchLabel')}
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            )}
          </div>

          {/* Clear all filters / category selection */}
          {showClearAll && onClearFilters && (
            <button
              type="button"
              onClick={onClearFilters}
              aria-label={t('filters.clearAll')}
              title={t('filters.clearAll')}
              className="flex-shrink-0 w-5 h-5 rounded-full bg-violet-100 text-violet-500 hover:bg-violet-200 flex items-center justify-center transition-colors"
            >
              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}

          {/* Filter icon button — visible only when user has searched */}
          <button
            type="button"
            onClick={onToggleFilters}
            aria-expanded={isFilterOpen}
            aria-haspopup="dialog"
            aria-label={t('filters.title')}
            tabIndex={searchQuery ? undefined : -1}
            className={`relative flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center transition-colors${!searchQuery ? ' invisible' : ''} ${
              filterCount > 0 || isFilterOpen
                ? 'bg-violet-100 text-violet-600'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            <svg className="w-[18px] h-[18px]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z"
              />
            </svg>
            {filterCount > 0 && (
              <span className="absolute -top-1 -right-1 bg-primary-600 text-white text-[9px] font-bold rounded-full w-4 h-4 flex items-center justify-center border-2 border-white leading-none">
                {filterCount}
              </span>
            )}
          </button>

          {/* Search Icon Button (right) */}
          <div className="flex-shrink-0 w-10 h-10 rounded-full bg-primary-600 flex items-center justify-center text-white">
            {catalogLoading || crawlerLoading ? (
              <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />
            ) : (
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            )}
          </div>
        </div>
      </div>
    </div>
  );
});

DirectionSearchBar.displayName = 'DirectionSearchBar';
