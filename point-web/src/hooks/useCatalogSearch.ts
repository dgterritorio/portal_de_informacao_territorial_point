import { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import { useTranslations, useLocale } from 'next-intl';
import { DirectionCategory, DirectionOption } from '@/data/directionData';
import {
  RichCatalogEntry,
  getCatalogEntries,
  getCatalogLabels,
  CatalogVocabularyDto,
  getFilterTemas,
  getFilterTiposConteudo,
  getFilterSistemasFonte,
  getFilterPublicosAlvo,
  getFilterAmbitosTerritoriais,
  Persona,
  Category,
} from '@/lib/catalogApi';
import { CrawlerSearchResult, searchCrawler } from '@/lib/crawlerSearchApi';
import { trackEvent } from '@/lib/analytics';
import { CatalogMetaMap, DirectionSearchBarHandle } from '@/components/DirectionSearchBar';
import {
  scoreItem,
  tabMatch,
  buildDynamicCategories,
  buildCategoryTagsMap,
  computeFacets,
  applyClientSideFilters,
  CatalogFacets,
  ActiveFilters,
} from '@/utils/catalogSearch';

// Helper function to convert kebab-case to camelCase
const kebabToCamel = (str: string): string => {
  return str.replace(/-([a-z])/g, (g) => g[1].toUpperCase());
};

export interface SearchableItem {
  type: 'category' | 'option';
  category: DirectionCategory;
  option?: DirectionOption;
  categoryTitle: string;
  categoryDescription: string;
  optionTitle?: string;
  optionDescription?: string;
  searchText: string;
}

export interface UseCatalogSearchReturn {
  // Core search state
  searchQuery: string;
  viewMode: 'idle' | 'suggest' | 'expanded';
  activeTab: string;

  // Results
  localResults: SearchableItem[];
  catalogResults: RichCatalogEntry[];
  crawlerResults: CrawlerSearchResult[];
  crawlerExpanded: boolean;

  // Loading
  catalogLoading: boolean;
  crawlerLoading: boolean;
  crawlerLoadingMore: boolean;
  isLoadingCategories: boolean;

  // Legacy filter state (kept for API compat)
  selectedPersonas: Persona[];
  selectedCategories: Category[];
  selectedLabels: string[];
  availableLabels: string[];

  // Classification filter state (v2)
  selectedTiposConteudo: string[];
  selectedSistemasFonte: string[];
  selectedAmbitosTerritoriais: string[];
  selectedTemas: string[];
  selectedPublicosAlvo: string[];

  // Filter vocabulary options loaded from API
  tiposConteudoOptions: CatalogVocabularyDto[];
  sistemasFonteOptions: CatalogVocabularyDto[];
  ambitosTerritoriaisOptions: CatalogVocabularyDto[];
  temasOptions: CatalogVocabularyDto[];
  publicosAlvoOptions: CatalogVocabularyDto[];

  isFilterOpen: boolean;
  filterCount: number;

  // Catalog data
  catalogEntries: RichCatalogEntry[];

  // Derived
  dynamicCategories: DirectionCategory[];
  catalogMetaMap: CatalogMetaMap;

  // Suggest panel data (top 3 per column)
  suggestColumns: {
    recommended: RichCatalogEntry[];
    platforms: RichCatalogEntry[];
    questions: RichCatalogEntry[];
  };

  // Tab counts for ExpandedResultsView
  tabCounts: Record<string, number>;

  // Results filtered by active tab
  filteredResultsByTab: RichCatalogEntry[];

  // Ref for clearing search bar input
  searchBarRef: React.RefObject<DirectionSearchBarHandle>;
  categoryTagsMap: Record<string, string[]>;
  catalogFacets: CatalogFacets | null;

  // Actions
  handleQueryChange: (q: string) => void;
  handleClear: () => void;
  handleExpandResults: (entry?: RichCatalogEntry) => void;
  handleTabChange: (tab: string) => void;
  handleFilterToggle: () => void;
  handlePersonaChange: (personas: Persona[]) => void;
  handleCategoryChange: (categories: Category[]) => void;
  handleLabelChange: (labels: string[]) => void;
  handleTiposConteudoChange: (values: string[]) => void;
  handleSistemasFonteChange: (values: string[]) => void;
  handleAmbitosTerritoriaisChange: (values: string[]) => void;
  handleTemasChange: (values: string[]) => void;
  handlePublicosAlvoChange: (values: string[]) => void;
  handleClearAllFilters: () => void;
  handleSeeMoreCrawler: () => void;
  handleSearchResults: (results: SearchableItem[]) => void;
  handleCatalogResults: (results: RichCatalogEntry[]) => void;
  handleCrawlerResults: (results: CrawlerSearchResult[], query?: string) => void;
  handleCategoryClick: (category: DirectionCategory) => void;

  // Translation helpers
  getCategoryTitle: (category: DirectionCategory) => string;
  getCategoryDescription: (category: DirectionCategory) => string;
  getOptionTitle: (option: DirectionOption) => string;
  getOptionDescription: (option: DirectionOption) => string;
}

export function useCatalogSearch(
  onSearch?: () => void
): UseCatalogSearchReturn {
  const t = useTranslations('direction');
  const locale = useLocale();

  // -------------------------------------------------------------------------
  // Core search state
  // -------------------------------------------------------------------------
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'idle' | 'suggest' | 'expanded'>('idle');
  const [activeTab, setActiveTab] = useState('todos');

  // -------------------------------------------------------------------------
  // Results state
  // -------------------------------------------------------------------------
  const [localResults, setLocalResults] = useState<SearchableItem[]>([]);
  const [catalogResults, setCatalogResults] = useState<RichCatalogEntry[]>([]);
  const [crawlerResults, setCrawlerResults] = useState<CrawlerSearchResult[]>([]);
  const [crawlerExpanded, setCrawlerExpanded] = useState(false);

  // -------------------------------------------------------------------------
  // Loading state
  // -------------------------------------------------------------------------
  const [catalogLoading, setCatalogLoading] = useState(false);
  const [crawlerLoading, setCrawlerLoading] = useState(false);
  const [crawlerLoadingMore, setCrawlerLoadingMore] = useState(false);
  const [isLoadingCategories, setIsLoadingCategories] = useState(true);

  // -------------------------------------------------------------------------
  // Filter state
  // -------------------------------------------------------------------------
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [selectedPersonas, setSelectedPersonas] = useState<Persona[]>([]);
  const [selectedCategories, setSelectedCategories] = useState<Category[]>([]);
  const [selectedLabels, setSelectedLabels] = useState<string[]>([]);
  const [availableLabels, setAvailableLabels] = useState<string[]>([]);

  // v2 classification filters
  const [selectedTiposConteudo, setSelectedTiposConteudo] = useState<string[]>([]);
  const [selectedSistemasFonte, setSelectedSistemasFonte] = useState<string[]>([]);
  const [selectedAmbitosTerritoriais, setSelectedAmbitosTerritoriais] = useState<string[]>([]);
  const [selectedTemas, setSelectedTemas] = useState<string[]>([]);
  const [selectedPublicosAlvo, setSelectedPublicosAlvo] = useState<string[]>([]);

  // Filter vocabulary options loaded from API
  const [tiposConteudoOptions, setTiposConteudoOptions] = useState<CatalogVocabularyDto[]>([]);
  const [sistemasFonteOptions, setSistemasFonteOptions] = useState<CatalogVocabularyDto[]>([]);
  const [ambitosTerritoriaisOptions, setAmbitosTerritoriaisOptions] = useState<CatalogVocabularyDto[]>([]);
  const [temasOptions, setTemasOptions] = useState<CatalogVocabularyDto[]>([]);
  const [publicosAlvoOptions, setPublicosAlvoOptions] = useState<CatalogVocabularyDto[]>([]);

  // -------------------------------------------------------------------------
  // Catalog data
  // -------------------------------------------------------------------------
  const [catalogEntries, setCatalogEntries] = useState<RichCatalogEntry[]>([]);

  // -------------------------------------------------------------------------
  // Refs
  // -------------------------------------------------------------------------
  const lastCrawlerQuery = useRef('');
  const searchBarRef = useRef<DirectionSearchBarHandle>(null);
  // Remembers if the user was in expanded view while they briefly clear/retype a query
  const wasExpandedRef = useRef(false);

  // -------------------------------------------------------------------------
  // Derived: filter count (counts only active v2 classification filters)
  // -------------------------------------------------------------------------
  const filterCount = selectedTiposConteudo.length + selectedSistemasFonte.length +
    selectedAmbitosTerritoriais.length + selectedTemas.length + selectedPublicosAlvo.length;

  // -------------------------------------------------------------------------
  // useMemo: catalogMetaMap
  // -------------------------------------------------------------------------
  const catalogMetaMap = useMemo<CatalogMetaMap>(() => {
    const map: CatalogMetaMap = {};
    catalogEntries.forEach((entry) => {
      const categoryId = `catalog-${entry.label || 'other'}`;
      const optionId = `catalog-${entry.id}`;
      const meta = {
        persona: entry.persona,
        category: entry.category,
        label: entry.label,
      };
      if (!map[categoryId]) {
        map[categoryId] = meta;
      }
      map[optionId] = meta;
    });
    return map;
  }, [catalogEntries]);

  // -------------------------------------------------------------------------
  // useMemo: dynamicCategories
  // -------------------------------------------------------------------------
  const dynamicCategories = useMemo<DirectionCategory[]>(
    () => buildDynamicCategories(tiposConteudoOptions, catalogEntries, locale),
    [tiposConteudoOptions, catalogEntries, locale]
  );

  // -------------------------------------------------------------------------
  // useMemo: categoryTagsMap
  // -------------------------------------------------------------------------
  const categoryTagsMap = useMemo<Record<string, string[]>>(
    () => buildCategoryTagsMap(dynamicCategories, catalogEntries, locale),
    [dynamicCategories, catalogEntries, locale]
  );

  // -------------------------------------------------------------------------
  // Translation helpers
  // -------------------------------------------------------------------------
  const getCategoryTitle = useCallback(
    (category: DirectionCategory): string => {
      if (category.id.startsWith('catalog-')) {
        return category.titleKey;
      }
      return t(`categories.${kebabToCamel(category.id)}.title` as any);
    },
    [t]
  );

  const getCategoryDescription = useCallback(
    (category: DirectionCategory): string => {
      if (category.id.startsWith('catalog-')) {
        return category.descriptionKey;
      }
      return t(`categories.${kebabToCamel(category.id)}.description` as any);
    },
    [t]
  );

  const getOptionTitle = useCallback(
    (option: DirectionOption): string => {
      if (option.id.startsWith('catalog-')) {
        return option.titleKey;
      }
      return t(`options.${kebabToCamel(option.id)}.title` as any);
    },
    [t]
  );

  const getOptionDescription = useCallback(
    (option: DirectionOption): string => {
      if (option.id.startsWith('catalog-')) {
        return option.descriptionKey;
      }
      return t(`options.${kebabToCamel(option.id)}.description` as any);
    },
    [t]
  );

  // -------------------------------------------------------------------------
  // useMemo: suggestColumns
  // -------------------------------------------------------------------------
  const suggestColumns = useMemo(() => {
    if (!searchQuery || searchQuery.length < 2) {
      return { recommended: [], platforms: [], questions: [] };
    }

    // When the catalog API has already responded with zero results for this
    // query, trust that decision — don't override it with client-side
    // substring matches that the server's full-text search rejected.
    if (!catalogLoading && catalogResults.length === 0) {
      return { recommended: [], platforms: [], questions: [] };
    }

    // Minimum relevance threshold: only show results with at least a
    // descricaoCurta match (score ≥ 20).  Weak matches like tipoRecurso
    // substring hits (score 10) are almost always irrelevant for short
    // or nonsense queries.
    const MIN_SUGGEST_SCORE = 20;

    const scored = catalogEntries
      .map((entry) => ({ entry, score: scoreItem(entry, searchQuery) }))
      .filter(({ score }) => score >= MIN_SUGGEST_SCORE)
      .sort((a, b) => b.score - a.score);

    const recommended = scored.slice(0, 3).map(({ entry }) => entry);

    const platforms = scored
      .filter(
        ({ entry }) =>
          tabMatch(entry, 'plataformas') || tabMatch(entry, 'apis')
      )
      .slice(0, 3)
      .map(({ entry }) => entry);

    const questions = scored
      .filter(({ entry }) => {
        const q = searchQuery.toLowerCase();
        return entry.questoesAssociadas?.some((qa) =>
          qa.toLowerCase().includes(q)
        );
      })
      .slice(0, 3)
      .map(({ entry }) => entry);

    return { recommended, platforms, questions };
  }, [catalogEntries, searchQuery, catalogLoading, catalogResults]);

  // -------------------------------------------------------------------------
  // useMemo: effectiveCatalogResults
  // API results are the primary source but must be re-sorted by relevance
  // (query similarity) first, with priority as a secondary tiebreaker.
  // We only fall back to client-side scoring while the API request is
  // still in-flight.  Once the API responds (even with an empty list) we
  // trust that result — otherwise nonsense queries like "asdf" would still
  // show irrelevant matches via the fallback.
  // -------------------------------------------------------------------------
  const effectiveCatalogResults = useMemo<RichCatalogEntry[]>(() => {
    if (!catalogLoading && catalogResults.length === 0) return [];

    // When there is no active search query but catalogResults is non-empty
    // (populated by a category click), return them as-is — no relevance
    // scoring is needed because they were already filtered by category.
    if (!searchQuery || searchQuery.length < 2) {
      return catalogResults;
    }

    // Sort by relevance score (query similarity) first, then by priority
    // as a secondary tiebreaker.  scoreItem already includes a small
    // priority bonus (+15 Alta, +5 featuredOnHome), so entries with
    // similar relevance but higher priority naturally sort higher.
    const MIN_RELEVANCE_SCORE = 20;

    if (catalogResults.length > 0) {
      // Re-sort API results by relevance (they come sorted by priority)
      return [...catalogResults]
        .map((entry) => ({ entry, score: scoreItem(entry, searchQuery) }))
        .filter(({ score }) => score >= MIN_RELEVANCE_SCORE)
        .sort((a, b) => b.score - a.score)
        .map(({ entry }) => entry);
    }

    // While API is still loading, show client-scored results as a preview
    return catalogEntries
      .map((entry) => ({ entry, score: scoreItem(entry, searchQuery) }))
      .filter(({ score }) => score >= MIN_RELEVANCE_SCORE)
      .sort((a, b) => b.score - a.score)
      .map(({ entry }) => entry);
  }, [catalogResults, catalogLoading, catalogEntries, searchQuery]);

  // -------------------------------------------------------------------------
  // useMemo: catalogFacets — facet counts derived from the full result set
  // -------------------------------------------------------------------------
  const catalogFacets = useMemo<CatalogFacets | null>(
    () => (effectiveCatalogResults.length > 0 ? computeFacets(effectiveCatalogResults) : null),
    [effectiveCatalogResults],
  );

  // -------------------------------------------------------------------------
  // useMemo: filteredCatalogResults — client-side filter applied to result set
  // -------------------------------------------------------------------------
  const filteredCatalogResults = useMemo<RichCatalogEntry[]>(
    () =>
      applyClientSideFilters(effectiveCatalogResults, {
        tipoConteudo: selectedTiposConteudo,
        temas: selectedTemas,
        sistemaFonte: selectedSistemasFonte,
        ambitoTerritorial: selectedAmbitosTerritoriais,
        publicoAlvo: selectedPublicosAlvo,
      }, locale),
    [
      effectiveCatalogResults,
      selectedTiposConteudo,
      selectedTemas,
      selectedSistemasFonte,
      selectedAmbitosTerritoriais,
      selectedPublicosAlvo,
      locale,
    ],
  );

  // -------------------------------------------------------------------------
  // useMemo: tabCounts
  // -------------------------------------------------------------------------
  const tabCounts = useMemo<Record<string, number>>(() => {
    return {
      todos: filteredCatalogResults.length,
      plataformas: filteredCatalogResults.filter((e) => tabMatch(e, 'plataformas')).length,
      apis: filteredCatalogResults.filter((e) => tabMatch(e, 'apis')).length,
      indicadores: filteredCatalogResults.filter((e) => tabMatch(e, 'indicadores')).length,
      documentos: filteredCatalogResults.filter((e) => tabMatch(e, 'documentos')).length,
      ajuda: filteredCatalogResults.filter((e) => tabMatch(e, 'ajuda')).length,
      web: crawlerResults.length,
    };
  }, [filteredCatalogResults, crawlerResults]);

  // -------------------------------------------------------------------------
  // useMemo: filteredResultsByTab
  // -------------------------------------------------------------------------
  const filteredResultsByTab = useMemo<RichCatalogEntry[]>(() => {
    if (activeTab === 'todos') return filteredCatalogResults;
    return filteredCatalogResults.filter((e) => tabMatch(e, activeTab));
  }, [filteredCatalogResults, activeTab]);

  // -------------------------------------------------------------------------
  // Effects: fetch catalog entries
  // -------------------------------------------------------------------------
  useEffect(() => {
    let ignore = false;
    const fetchEntries = async () => {
      setIsLoadingCategories(true);
      try {
        const entries = await getCatalogEntries(locale);
        if (!ignore) setCatalogEntries(entries);
      } catch (error) {
        console.error('Error fetching catalog entries:', error);
      } finally {
        if (!ignore) setIsLoadingCategories(false);
      }
    };
    fetchEntries();
    return () => { ignore = true; };
  }, [locale]);

  // -------------------------------------------------------------------------
  // Effects: fetch available labels
  // -------------------------------------------------------------------------
  useEffect(() => {
    const fetchLabels = async () => {
      try {
        const labels = await getCatalogLabels();
        setAvailableLabels(labels);
      } catch (error) {
        console.error('Error fetching catalog labels:', error);
      }
    };
    fetchLabels();
  }, []);

  // -------------------------------------------------------------------------
  // Effects: fetch classification filter vocabulary options from API
  // -------------------------------------------------------------------------
  useEffect(() => {
    const fetchVocabularies = async () => {
      try {
        const [temas, tipos, sistemas, publicos, ambitos] = await Promise.all([
          getFilterTemas(),
          getFilterTiposConteudo(),
          getFilterSistemasFonte(),
          getFilterPublicosAlvo(),
          getFilterAmbitosTerritoriais(),
        ]);
        setTemasOptions(temas);
        setTiposConteudoOptions(tipos);
        setSistemasFonteOptions(sistemas);
        setPublicosAlvoOptions(publicos);
        setAmbitosTerritoriaisOptions(ambitos);
      } catch (error) {
        console.error('Error fetching catalog filter vocabularies:', error);
      }
    };
    fetchVocabularies();
  }, []);

  // -------------------------------------------------------------------------
  // Effects: Escape key listener
  // -------------------------------------------------------------------------
  const hasSearchQuery =
    localResults.length > 0 || catalogResults.length > 0 || crawlerResults.length > 0;

  const handleClear = useCallback(() => {
    setLocalResults([]);
    setCatalogResults([]);
    setCrawlerResults([]);
    setCatalogLoading(false);
    setCrawlerLoading(false);
    setSearchQuery('');
    setViewMode('idle');
    setActiveTab('todos');
    setIsFilterOpen(false);
    wasExpandedRef.current = false;
    searchBarRef.current?.clear();
    trackEvent('direction-search-cleared');
  }, []);

  useEffect(() => {
    if (!hasSearchQuery && !isFilterOpen && viewMode === 'idle') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (isFilterOpen) {
        setIsFilterOpen(false);
      } else {
        handleClear();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [hasSearchQuery, isFilterOpen, viewMode, handleClear]);

  // -------------------------------------------------------------------------
  // Actions
  // -------------------------------------------------------------------------
  const handleQueryChange = useCallback((q: string) => {
    setSearchQuery(q);
    // Always clear stale results immediately so they never linger for a new query
    setCatalogResults([]);
    setCrawlerResults([]);
    if (q.length < 2) {
      setViewMode((prev) => {
        if (prev === 'expanded') wasExpandedRef.current = true;
        return 'idle';
      });
      setCatalogLoading(false);
      setCrawlerLoading(false);
    } else {
      setViewMode((prev) => {
        if (prev === 'expanded' || wasExpandedRef.current) {
          wasExpandedRef.current = false;
          return 'expanded';
        }
        return 'suggest';
      });
      setCatalogLoading(true);
      setCrawlerLoading(true);
    }
  }, []);

  const handleExpandResults = useCallback((entry?: RichCatalogEntry) => {
    // entry will be used for pre-highlighting once ExpandedResultsView implements it
    void entry;
    setViewMode('expanded');
  }, []);

  const handleTabChange = useCallback(
    (tab: string) => {
      setActiveTab(tab);
      if (tab === 'web' && viewMode === 'suggest') {
        setViewMode('expanded');
      }
    },
    [viewMode]
  );

  const handleFilterToggle = useCallback(() => {
    setIsFilterOpen((v) => !v);
    if (viewMode === 'suggest') {
      setViewMode('expanded');
    }
  }, [viewMode]);

  const handlePersonaChange = useCallback((personas: Persona[]) => {
    setSelectedPersonas(personas);
  }, []);

  const handleCategoryChange = useCallback((categories: Category[]) => {
    setSelectedCategories(categories);
  }, []);

  const handleLabelChange = useCallback((labels: string[]) => {
    setSelectedLabels(labels);
  }, []);

  const handleTiposConteudoChange = useCallback((values: string[]) => {
    setSelectedTiposConteudo(values);
  }, []);

  const handleSistemasFonteChange = useCallback((values: string[]) => {
    setSelectedSistemasFonte(values);
  }, []);

  const handleAmbitosTerritoriaisChange = useCallback((values: string[]) => {
    setSelectedAmbitosTerritoriais(values);
  }, []);

  const handleTemasChange = useCallback((values: string[]) => {
    setSelectedTemas(values);
  }, []);

  const handlePublicosAlvoChange = useCallback((values: string[]) => {
    setSelectedPublicosAlvo(values);
  }, []);

  const handleClearAllFilters = useCallback(() => {
    setSelectedTiposConteudo([]);
    setSelectedSistemasFonte([]);
    setSelectedAmbitosTerritoriais([]);
    setSelectedTemas([]);
    setSelectedPublicosAlvo([]);
    setIsFilterOpen(false);
  }, []);

  const handleSearchResults = useCallback(
    (results: SearchableItem[]) => {
      setLocalResults(results);
      if (results.length > 0) {
        onSearch?.();
        trackEvent('direction-searched', {
          type: 'internal',
          resultCount: results.length,
        });
      }
    },
    [onSearch]
  );

  const handleCatalogResults = useCallback(
    (results: RichCatalogEntry[]) => {
      setCatalogLoading(false);
      setCatalogResults(results);
      if (results.length > 0) onSearch?.();
    },
    [onSearch]
  );

  const handleCrawlerResults = useCallback(
    (results: CrawlerSearchResult[], query?: string) => {
      setCrawlerLoading(false);
      // Filter out low-relevance crawler results.  Semantic search always
      // returns "nearest" vectors, even for nonsense queries, so we need a
      // meaningful threshold.  RRF scores below 0.05 are almost always
      // irrelevant matches.
      const MIN_CRAWLER_SCORE = 0.05;
      const filtered = results.filter((r) => r.score >= MIN_CRAWLER_SCORE);
      setCrawlerResults(filtered);
      setCrawlerExpanded(false);
      if (query) lastCrawlerQuery.current = query;
      if (filtered.length > 0) {
        onSearch?.();
        trackEvent('direction-searched', {
          type: 'crawler',
          query: query ?? '',
          resultCount: filtered.length,
        });
      }
    },
    [onSearch]
  );

  const handleSeeMoreCrawler = useCallback(async () => {
    const query = lastCrawlerQuery.current;
    if (!query || query.trim().length < 2) return;
    setCrawlerLoadingMore(true);
    trackEvent('direction-see-more', { query });
    try {
      const expanded = await searchCrawler(query, 20);
      // Apply the same minimum score filter as the initial search
      const MIN_CRAWLER_SCORE = 0.05;
      const filtered = expanded.filter((r) => r.score >= MIN_CRAWLER_SCORE);
      setCrawlerResults(filtered);
      setCrawlerExpanded(true);
    } catch (err) {
      console.error('Error fetching more crawler results:', err);
    } finally {
      setCrawlerLoadingMore(false);
    }
  }, []);

  const handleCategoryClick = useCallback(
    (category: DirectionCategory) => {
      const optionIds = new Set(category.options.map((o) => o.id));
      const entries = catalogEntries.filter((e) =>
        optionIds.has(`catalog-${e.catalogId ?? e.id}`)
      );
      setCatalogResults(entries);
      setViewMode('expanded');
      trackEvent('direction-category-opened', {
        categoryId: category.id,
        title: getCategoryTitle(category),
      });
    },
    [catalogEntries, getCategoryTitle]
  );

  return {
    // Core search state
    searchQuery,
    viewMode,
    activeTab,

    // Results
    localResults,
    catalogResults,
    crawlerResults,
    crawlerExpanded,

    // Loading
    catalogLoading,
    crawlerLoading,
    crawlerLoadingMore,
    isLoadingCategories,

    // Legacy filter state
    selectedPersonas,
    selectedCategories,
    selectedLabels,
    availableLabels,

    // v2 classification filter state
    selectedTiposConteudo,
    selectedSistemasFonte,
    selectedAmbitosTerritoriais,
    selectedTemas,
    selectedPublicosAlvo,

    // Filter vocabulary options
    tiposConteudoOptions,
    sistemasFonteOptions,
    ambitosTerritoriaisOptions,
    temasOptions,
    publicosAlvoOptions,

    isFilterOpen,
    filterCount,

    // Catalog data
    catalogEntries,

    // Derived
    dynamicCategories,
    catalogMetaMap,

    // Suggest panel data
    suggestColumns,

    // Tab counts
    tabCounts,

    // Results filtered by active tab
    filteredResultsByTab,

    // Ref
    searchBarRef,
    categoryTagsMap,
    catalogFacets,

    // Actions
    handleQueryChange,
    handleClear,
    handleExpandResults,
    handleTabChange,
    handleFilterToggle,
    handlePersonaChange,
    handleCategoryChange,
    handleLabelChange,
    handleTiposConteudoChange,
    handleSistemasFonteChange,
    handleAmbitosTerritoriaisChange,
    handleTemasChange,
    handlePublicosAlvoChange,
    handleClearAllFilters,
    handleSeeMoreCrawler,
    handleSearchResults,
    handleCatalogResults,
    handleCrawlerResults,
    handleCategoryClick,

    // Translation helpers
    getCategoryTitle,
    getCategoryDescription,
    getOptionTitle,
    getOptionDescription,
  };
}
