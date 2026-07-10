import React from 'react';
import { useTranslations } from 'next-intl';
import { CrawlerSearchResult } from '@/lib/crawlerSearchApi';

interface CrawlerResultsProps {
  results: CrawlerSearchResult[];
  isLoading?: boolean;
  onSeeMore?: () => void;
  isExpanded?: boolean;
  isLoadingMore?: boolean;
}

const CHUNK_MAX = 180;

/** Return just the hostname for display, fall back to the full URL. */
function displayHost(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return url;
  }
}

/** Deduplicate by URL, keeping the first (highest-score) chunk per page. */
function dedupe(results: CrawlerSearchResult[]): CrawlerSearchResult[] {
  const seen = new Set<string>();
  return results.filter((r) => {
    if (seen.has(r.url)) return false;
    seen.add(r.url);
    return true;
  });
}

/** Group results by hostname. */
function groupByHost(results: CrawlerSearchResult[]): Map<string, CrawlerSearchResult[]> {
  const groups = new Map<string, CrawlerSearchResult[]>();
  for (const r of results) {
    const host = displayHost(r.url);
    if (!groups.has(host)) groups.set(host, []);
    groups.get(host)!.push(r);
  }
  return groups;
}

function ResultItem({ result, t }: { result: CrawlerSearchResult; t: ReturnType<typeof useTranslations> }) {
  const title = result.title || displayHost(result.url);
  const excerpt =
    result.chunk.length > CHUNK_MAX
      ? result.chunk.slice(0, CHUNK_MAX) + '…'
      : result.chunk;

  return (
    <a
      key={result.url}
      href={result.url}
      target="_blank"
      rel="noopener noreferrer"
      className="block px-4 py-3 hover:bg-gray-100 transition-all duration-200 group border-l-4 border-transparent hover:border-gray-400"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="text-sm font-medium text-gray-900 group-hover:text-gray-700 transition-colors line-clamp-1">
              {title}
            </h3>
            {result.is_external && (
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-gray-200 text-gray-600 shrink-0">
                {t('externalSource')}
              </span>
            )}
          </div>
          <p className="text-xs text-gray-500 mt-0.5 truncate">{displayHost(result.url)}</p>
          <p className="text-xs text-gray-600 mt-1 line-clamp-2">{excerpt}</p>
        </div>
        <svg
          className="w-4 h-4 text-gray-300 group-hover:text-gray-500 shrink-0 mt-0.5 transition-colors"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
        </svg>
      </div>
    </a>
  );
}

export const CrawlerResults: React.FC<CrawlerResultsProps> = ({
  results,
  isLoading,
  onSeeMore,
  isExpanded,
  isLoadingMore,
}) => {
  const t = useTranslations('direction');

  if (isLoading) {
    return (
      <div className="w-full px-4 py-6">
        <div className="flex items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-400" />
          <span className="ml-3 text-gray-600">{t('searching')}</span>
        </div>
      </div>
    );
  }

  const deduped = dedupe(results);
  if (deduped.length === 0) return null;

  const grouped = groupByHost(deduped);

  return (
    <div className="w-full">
      {/* Header */}
      <div className="px-4 pt-3 pb-2 border-t border-gray-200">
        <span className="text-[10px] font-semibold text-gray-500 uppercase tracking-widest">
          {t('crawlerResults')}
        </span>
      </div>

      {/* Results grouped by hostname */}
      <div className="space-y-2 px-2 pb-2">
        {Array.from(grouped.entries()).map(([host, hostResults]) => (
          <div key={host} className="rounded-lg border border-gray-200 overflow-hidden">
            {/* Section header */}
            <div className="px-3 py-2 border-b border-gray-200">
              <div className="flex items-center gap-2">
                <svg className="w-3.5 h-3.5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9" />
                </svg>
                <span className="text-xs font-medium text-gray-800">{host}</span>
                <span className="text-xs text-gray-500 font-medium px-1.5 py-0.5">({hostResults.length})</span>
              </div>
            </div>
            {/* Results in this section */}
            <div className="divide-y divide-gray-100">
              {hostResults.map((result) => (
                <ResultItem key={result.url} result={result} t={t} />
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* "Ver mais resultados" link */}
      {!isExpanded && onSeeMore && (
        <div className="pb-2 text-center">
          <button
            onClick={onSeeMore}
            disabled={isLoadingMore}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors disabled:opacity-50"
          >
            {isLoadingMore ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-2 border-gray-400 border-t-transparent" />
                {t('searching')}
              </>
            ) : (
              <>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
                {t('seeMoreResults')}
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
};

