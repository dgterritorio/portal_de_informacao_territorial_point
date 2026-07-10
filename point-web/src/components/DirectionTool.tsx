import React, { useState, useMemo, useCallback } from 'react';
import { useTranslations } from 'next-intl';
import { CategoryCloud } from './CategoryCloud';
import { DirectionSearchBar } from './DirectionSearchBar';
import { CombinedFiltersMenu } from './FilterBar';
import { SuggestPanel } from './SuggestPanel';
import { ExpandedResultsView } from './ExpandedResultsView';
import { useCatalogSearch } from '@/hooks/useCatalogSearch';

interface DirectionToolProps {
  onSearch?: () => void;
}

export const DirectionTool: React.FC<DirectionToolProps> = ({ onSearch }) => {
  const t = useTranslations('direction');
  const {
    viewMode,
    searchQuery,
    activeTab,
    crawlerResults,
    crawlerExpanded,
    crawlerLoadingMore,
    catalogLoading,
    crawlerLoading,
    isLoadingCategories,
    selectedTiposConteudo,
    selectedSistemasFonte,
    selectedAmbitosTerritoriais,
    selectedTemas,
    selectedPublicosAlvo,
    tiposConteudoOptions,
    sistemasFonteOptions,
    ambitosTerritoriaisOptions,
    temasOptions,
    publicosAlvoOptions,
    isFilterOpen,
    filterCount,
    dynamicCategories,
    catalogMetaMap,
    suggestColumns,
    tabCounts,
    filteredResultsByTab,
    searchBarRef,
    categoryTagsMap,
    getCategoryTitle,
    getCategoryDescription,
    getOptionTitle,
    getOptionDescription,
    handleQueryChange,
    handleClear,
    handleExpandResults,
    handleTabChange,
    handleFilterToggle,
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
    catalogFacets,
  } = useCatalogSearch(onSearch);

  // Local UI state: category cloud visibility is a pure UI concern
  const [categoriesVisible, setCategoriesVisible] = useState(false);

  const isCategoryView = viewMode === 'expanded' && !searchQuery;
  const showClearAll = filterCount > 0;

  const handleClearAllSelections = useCallback(() => {
    handleClearAllFilters();
  }, [handleClearAllFilters]);

  // Derive cloud category items from hook data
  const cloudCategories = useMemo(
    () =>
      dynamicCategories.map((cat) => ({
        label: getCategoryTitle(cat),
        tags: categoryTagsMap[cat.id] ?? [],
        onClick: () => { handleCategoryClick(cat); setCategoriesVisible(true); },
      })),
    [dynamicCategories, getCategoryTitle, categoryTagsMap, handleCategoryClick]
  );

  return (
    <div className="w-full">
      {/* Search Bar */}
      <DirectionSearchBar
        ref={searchBarRef}
        categories={dynamicCategories}
        onSearchResults={handleSearchResults}
        onCatalogResults={handleCatalogResults}
        onCrawlerResults={handleCrawlerResults}
        getCategoryTitle={getCategoryTitle}
        getCategoryDescription={getCategoryDescription}
        getOptionTitle={getOptionTitle}
        getOptionDescription={getOptionDescription}
        catalogMetaMap={catalogMetaMap}
        filterCount={filterCount}
        isFilterOpen={isFilterOpen}
        onToggleFilters={handleFilterToggle}
        onClearFilters={handleClearAllSelections}
        showClearAll={showClearAll}
        categoriesVisible={categoriesVisible}
        onToggleCategories={() => setCategoriesVisible((v) => !v)}
        onQueryChange={handleQueryChange}
        onClear={handleClear}
      />

      {/* Filter panel — wider than search bar to accommodate 5 classification columns */}
      <div className="w-full max-w-6xl mx-auto">
        <CombinedFiltersMenu
          variant="pill"
          isOpen={isFilterOpen}
          onOpenChange={(open) => { if (open !== isFilterOpen) handleFilterToggle(); }}
          selectedTiposConteudo={selectedTiposConteudo}
          selectedSistemasFonte={selectedSistemasFonte}
          selectedAmbitosTerritoriais={selectedAmbitosTerritoriais}
          selectedTemas={selectedTemas}
          selectedPublicosAlvo={selectedPublicosAlvo}
          tiposConteudoOptions={tiposConteudoOptions}
          sistemasFonteOptions={sistemasFonteOptions}
          ambitosTerritoriaisOptions={ambitosTerritoriaisOptions}
          temasOptions={temasOptions}
          publicosAlvoOptions={publicosAlvoOptions}
          onTiposConteudoChange={handleTiposConteudoChange}
          onSistemasFonteChange={handleSistemasFonteChange}
          onAmbitosTerritoriaisChange={handleAmbitosTerritoriaisChange}
          onTemasChange={handleTemasChange}
          onPublicosAlvoChange={handlePublicosAlvoChange}
          facets={catalogFacets ?? undefined}
        />
      </div>

      {/* Suggest panel — shown while typing, before expanding */}
      {viewMode === 'suggest' && searchQuery.length >= 2 && (
        (suggestColumns.recommended.length > 0 ||
        suggestColumns.platforms.length > 0 ||
        suggestColumns.questions.length > 0) ? (
          <SuggestPanel
            suggestColumns={suggestColumns}
            onExpandResults={handleExpandResults}
            onExpandResultsWeb={() => {
              handleExpandResults();
              handleTabChange('web');
            }}
            onSelectEntry={(entry) => handleExpandResults(entry)}
            searchQuery={searchQuery}
          />
        ) : !catalogLoading && !crawlerLoading ? (
          <div className="w-full mt-1 z-50 bg-white border border-gray-200 shadow-xl rounded-2xl overflow-hidden">
            <div className="flex flex-col items-center justify-center py-8 px-4 text-center">
              <svg
                className="w-12 h-12 mb-3 text-gray-300"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                />
              </svg>
              <p className="text-sm font-medium text-gray-700">{t('suggest.noResultsTitle')}</p>
              <p className="text-xs text-gray-500 mt-1 max-w-xs">
                {t('suggest.noResultsDescription', { query: searchQuery })}
              </p>
            </div>
          </div>
        ) : null
      )}

      {/* Category pill cloud — shown when idle or when showing category results (no active query) */}
      {(viewMode === 'idle' || (viewMode === 'expanded' && !searchQuery)) && (
        isLoadingCategories ? (
          <div className="flex justify-center py-8">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-white/60" />
          </div>
        ) : (
          <CategoryCloud categories={cloudCategories} visible={categoriesVisible} />
        )
      )}

      {/* Expanded results — full result grid with tabs */}
      {viewMode === 'expanded' && (
        <ExpandedResultsView
          crawlerResults={crawlerResults}
          crawlerExpanded={crawlerExpanded}
          crawlerLoadingMore={crawlerLoadingMore}
          activeTab={activeTab}
          tabCounts={tabCounts}
          filteredResultsByTab={filteredResultsByTab}
          onTabChange={handleTabChange}
          onSeeMoreCrawler={handleSeeMoreCrawler}
          onClose={handleClear}
        />
      )}

    </div>
  );
};
