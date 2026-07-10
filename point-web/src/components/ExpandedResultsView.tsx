import React from 'react';
import { useTranslations } from 'next-intl';
import { RichCatalogEntry } from '@/lib/catalogApi';
import { CrawlerSearchResult } from '@/lib/crawlerSearchApi';
import { CrawlerResults } from './CrawlerResults';
import { CatalogResultCard } from './CatalogResultCard';
import { ResultTabs } from './ResultTabs';

interface ExpandedResultsViewProps {
  crawlerResults: CrawlerSearchResult[];
  crawlerExpanded: boolean;
  crawlerLoadingMore: boolean;
  activeTab: string;
  tabCounts: Record<string, number>;
  filteredResultsByTab: RichCatalogEntry[];
  onTabChange: (tab: string) => void;
  onSeeMoreCrawler: () => void;
  onClose: () => void;
}

const PRESET_TOPICS = ['Cartografia', 'Cadastro', 'Ordenamento', 'SNIG'];

export const ExpandedResultsView: React.FC<ExpandedResultsViewProps> = ({
  crawlerResults,
  crawlerExpanded,
  crawlerLoadingMore,
  activeTab,
  tabCounts,
  filteredResultsByTab,
  onTabChange,
  onSeeMoreCrawler,
  onClose,
}) => {
  const t = useTranslations('direction');

  return (
    <div className="bg-white border border-gray-200 rounded-2xl p-6 mt-4 shadow-lg">
      <div className="grid grid-cols-1 md:grid-cols-[1fr_280px] gap-6">
        {/* ── Left column: results ── */}
        <div className="min-w-0">
          {/* Tab bar */}
          <ResultTabs
            activeTab={activeTab}
            tabCounts={tabCounts}
            onTabChange={onTabChange}
          />

          {/* Result content */}
          <div role="tabpanel" id={`tabpanel-${activeTab}`} className="mt-4">
            {activeTab === 'web' ? (
              <CrawlerResults
                results={crawlerResults}
                isExpanded={crawlerExpanded}
                isLoadingMore={crawlerLoadingMore}
                onSeeMore={onSeeMoreCrawler}
              />
            ) : filteredResultsByTab.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-gray-500">
                <svg
                  className="w-10 h-10 mb-3 opacity-50"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.5}
                    d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
                <p className="text-sm">{t('expanded.noResultsForCategory')}</p>
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                {filteredResultsByTab.map((entry) => (
                  <CatalogResultCard key={entry.id} entry={entry} />
                ))}
              </div>
            )}
          </div>

          {/* Close button */}
          <div className="mt-6 flex justify-center">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-gray-500 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <span aria-hidden="true">×</span>
              {t('expanded.closeResults')}
            </button>
          </div>
        </div>

        {/* ── Right column: sticky sidebar ── */}
        <aside className="hidden md:flex flex-col gap-4 sticky top-4 self-start">
          {/* How to read results box */}
          <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
            <div className="flex items-center gap-2 mb-2">
              <span aria-hidden="true" className="text-base">ℹ️</span>
              <h2 className="font-sans text-sm font-semibold text-gray-900">{t('expanded.howToReadTitle')}</h2>
            </div>
            <p className="text-xs text-gray-700 leading-relaxed">
              {t('expanded.howToReadText')}
            </p>
          </div>

          {/* Section descriptions box */}
          <div className="bg-gray-50 border border-gray-200 rounded-xl p-4">
            <h2 className="font-sans text-xs font-semibold uppercase tracking-wide text-gray-900 mb-3">
              {t('expanded.sectionsTitle')}
            </h2>
            <ul className="flex flex-col gap-3">
              <li>
                <p className="text-xs font-medium text-gray-900 mb-0.5">Plataformas</p>
                <p className="text-xs text-gray-700 leading-relaxed">{t('expanded.sectionPlataformas')}</p>
              </li>
              <li>
                <p className="text-xs font-medium text-gray-900 mb-0.5">APIs</p>
                <p className="text-xs text-gray-700 leading-relaxed">{t('expanded.sectionApis')}</p>
              </li>
              <li>
                <p className="text-xs font-medium text-gray-900 mb-0.5">Web</p>
                <p className="text-xs text-gray-700 leading-relaxed">{t('expanded.sectionWeb')}</p>
              </li>
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
};
