import React from 'react';
import { useTranslations } from 'next-intl';
import { RichCatalogEntry } from '@/lib/catalogApi';
import { getCatalogThumbnail } from '@/utils/catalogThumbnail';

interface SuggestPanelProps {
  suggestColumns: {
    recommended: RichCatalogEntry[];
    platforms: RichCatalogEntry[];
    questions: RichCatalogEntry[];
  };
  onExpandResults: () => void;
  onExpandResultsWeb: () => void;
  onSelectEntry: (entry: RichCatalogEntry) => void;
  searchQuery: string;
}

interface SuggestItemProps {
  entry: RichCatalogEntry;
  onClick: () => void;
  /** When true, show the best matching questaoAssociada instead of the title */
  preferQuestion?: boolean;
  searchQuery?: string;
}

const SuggestItem: React.FC<SuggestItemProps> = ({
  entry,
  onClick,
  preferQuestion = false,
  searchQuery = '',
}) => {
  const thumbnail = getCatalogThumbnail(entry);

  // For the questions column: use the first questaoAssociada that contains the query,
  // or fall back to the first questaoAssociada, otherwise use the title.
  const displayTitle = React.useMemo(() => {
    if (!preferQuestion) return entry.titulo;
    const questions = entry.questoesAssociadas;
    if (!questions || questions.length === 0) return entry.titulo;
    const queryLower = searchQuery.toLowerCase();
    const matching = queryLower
      ? questions.find((q) => q.toLowerCase().includes(queryLower))
      : undefined;
    return matching ?? questions[0];
  }, [entry, preferQuestion, searchQuery]);

  return (
    <button
      type="button"
      onClick={onClick}
      className="flex items-start gap-2 w-full text-left px-2 py-1.5 rounded-lg hover:bg-gray-100 transition-colors duration-150 group focus-visible:ring-1 focus-visible:ring-primary-500 focus:outline-none"
    >
      {/* Thumbnail 32×32 */}
      <img
        src={thumbnail.src}
        alt={thumbnail.alt}
        className="w-8 h-8 rounded object-cover shrink-0 mt-0.5"
      />

      {/* Text */}
      <div className="flex-1 min-w-0">
        <div className="flex items-baseline gap-1 flex-wrap">
          <span className="text-sm font-medium text-gray-900 leading-snug line-clamp-1">
            {displayTitle}
          </span>
          {!preferQuestion && entry.sigla && (
            <span className="text-xs text-gray-400 shrink-0">({entry.sigla})</span>
          )}
        </div>
        {entry.descricaoCurta && (
          <p className="text-xs text-gray-500 mt-0.5 line-clamp-1">
            {entry.descricaoCurta}
          </p>
        )}
      </div>
    </button>
  );
};

interface ColumnProps {
  label: string;
  noSuggestionsLabel: string;
  entries: RichCatalogEntry[];
  onSelectEntry: (entry: RichCatalogEntry) => void;
  preferQuestion?: boolean;
  searchQuery?: string;
}

const SuggestColumn: React.FC<ColumnProps> = ({
  label,
  noSuggestionsLabel,
  entries,
  onSelectEntry,
  preferQuestion = false,
  searchQuery = '',
}) => (
  <div className="flex flex-col gap-1">
    {/* Column header */}
    <p className="text-[10px] font-semibold uppercase tracking-widest text-gray-400 px-2 mb-1">
      {label}
    </p>

    {entries.length === 0 ? (
      <p className="text-xs text-gray-300 px-2 py-1">{noSuggestionsLabel}</p>
    ) : (
      entries.slice(0, 3).map((entry) => (
        <SuggestItem
          key={entry.id}
          entry={entry}
          onClick={() => onSelectEntry(entry)}
          preferQuestion={preferQuestion}
          searchQuery={searchQuery}
        />
      ))
    )}
  </div>
);

export const SuggestPanel: React.FC<SuggestPanelProps> = ({
  suggestColumns,
  onExpandResults,
  onExpandResultsWeb,
  onSelectEntry,
  searchQuery,
}) => {
  const t = useTranslations('direction');

  // When all columns are empty, display a "no results" message
  const hasAnyResults = suggestColumns.recommended.length > 0 ||
    suggestColumns.platforms.length > 0 ||
    suggestColumns.questions.length > 0;

  if (!hasAnyResults) {
    return (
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
    );
  }

  return (
    <div
      role="listbox"
      aria-label={t('suggest.recommendedResults')}
      className="w-full mt-1 z-50 bg-white border border-gray-200 shadow-xl rounded-2xl overflow-hidden"
    >
      {/* Three-column grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-4 p-3 sm:p-4">
        <SuggestColumn
          label={t('suggest.recommendedResults')}
          noSuggestionsLabel={t('suggest.noSuggestions')}
          entries={suggestColumns.recommended}
          onSelectEntry={onSelectEntry}
          searchQuery={searchQuery}
        />
        <SuggestColumn
          label={t('suggest.platformsAndServices')}
          noSuggestionsLabel={t('suggest.noSuggestions')}
          entries={suggestColumns.platforms}
          onSelectEntry={onSelectEntry}
          searchQuery={searchQuery}
        />
        <SuggestColumn
          label={t('suggest.frequentQuestions')}
          noSuggestionsLabel={t('suggest.noSuggestions')}
          entries={suggestColumns.questions}
          onSelectEntry={onSelectEntry}
          preferQuestion
          searchQuery={searchQuery}
        />
      </div>

      {/* Divider */}
      <div className="border-t border-gray-200 mx-4" />

      {/* Footer CTAs */}
      <div className="flex items-center justify-between px-4 py-3">
        <button
          type="button"
          onClick={onExpandResults}
          className="text-sm text-gray-600 hover:text-gray-900 transition-colors duration-150"
        >
          {t('suggest.viewAllResults')} →
        </button>
        <button
          type="button"
          onClick={onExpandResultsWeb}
          className="text-sm text-gray-600 hover:text-gray-900 transition-colors duration-150"
        >
          {t('suggest.searchDgtSites')} ↗
        </button>
      </div>
    </div>
  );
};
