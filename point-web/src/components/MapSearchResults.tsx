import React, { useState, useEffect } from 'react';
import type { PointItem } from '@/lib/pointCollectionApi';

const MAX_THEME_TABS = 5;

const TOPIC_CAT_LABELS: Record<string, string> = {
  imageryBaseMapsEarthCover:        'Imagens e Cartografia',
  environment:                      'Ambiente',
  location:                         'Localização',
  planningCadastre:                 'Planeamento e Cadastro',
  transportation:                   'Transportes',
  boundaries:                       'Limites Administrativos',
  elevation:                        'Altimetria',
  inlandWaters:                     'Águas Interiores',
  geoscientificInformation:         'Informação geocientífica',
  oceans:                           'Oceanos',
  society:                          'Sociedade',
  economy:                          'Economia',
  utilitiesCommunication:           'Utilidades e Comunicação',
  structure:                        'Património Edificado',
  health:                           'Saúde',
  farming:                          'Agricultura',
  biota:                            'Flora e Fauna',
  climatologyMeteorologyAtmosphere: 'Clima e Meteorologia',
  intelligenceMilitary:             'Defesa',
};

function computeThemeTabs(results: PointItem[]): string[] {
  const counts: Record<string, number> = {};
  for (const item of results) {
    for (const cat of item.topicCats ?? []) {
      counts[cat] = (counts[cat] ?? 0) + 1;
    }
  }
  return Object.entries(counts)
    .sort(([, a], [, b]) => b - a)
    .slice(0, MAX_THEME_TABS)
    .map(([cat]) => cat);
}

export interface MapSearchResultsProps {
  results: PointItem[];
  onSelectItem: (item: PointItem) => void;
  hintText: string;
  hintActionText: string;
  hintTooltipText: string;
  onScrollToMap: () => void;
  viewInSnigLabel: string;
}

export function MapSearchResults({
  results,
  onSelectItem,
  hintText,
  hintActionText,
  hintTooltipText,
  onScrollToMap,
  viewInSnigLabel,
}: MapSearchResultsProps) {
  const [activeTab, setActiveTab] = useState<string>('todos');

  useEffect(() => {
    setActiveTab('todos');
  }, [results]);

  if (results.length === 0) return null;

  const themeTabs = computeThemeTabs(results);
  const showTabs = themeTabs.length >= 2;

  const displayedResults = activeTab === 'todos'
    ? results
    : results.filter(r => r.topicCats?.includes(activeTab));

  const tabLabel = (tab: string): string => {
    if (tab === 'todos') return `Todos (${results.length})`;
    const label = TOPIC_CAT_LABELS[tab] ?? tab;
    const count = results.filter(r => r.topicCats?.includes(tab)).length;
    return `${label} (${count})`;
  };

  return (
    <div
      data-testid="map-search-results"
      className="mt-1 rounded-2xl bg-white border border-gray-200 shadow-xl overflow-hidden flex flex-col"
    >
      {showTabs && (
        <div className="flex gap-1 px-2 pt-2 pb-1 overflow-x-auto flex-shrink-0">
          {['todos', ...themeTabs].map(tab => (
            <button
              key={tab}
              role="tab"
              aria-selected={activeTab === tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`px-3 py-1 text-xs rounded-full font-medium whitespace-nowrap transition-colors flex-shrink-0 ${
                activeTab === tab
                  ? 'bg-primary-600 text-white'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              {tabLabel(tab)}
            </button>
          ))}
        </div>
      )}

      <div className="p-2 space-y-0.5 max-h-64 overflow-y-auto">
        {displayedResults.map((item) => (
          <div key={item.id} className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => onSelectItem(item)}
              className="flex-1 min-w-0 flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-gray-100 transition-colors text-left group"
            >
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-gray-900 truncate">
                  {item.title}
                </p>
                {item.description && (
                  <p className="text-xs text-gray-600 truncate mt-0.5">{item.description}</p>
                )}
              </div>
              {item.wmsUrl && (
                <span className="text-xs text-white bg-primary-500 px-2 py-0.5 rounded-full flex-shrink-0">
                  WMS
                </span>
              )}
            </button>
            {item.externalUrl && (
              <a
                href={item.externalUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                title={viewInSnigLabel}
                aria-label={viewInSnigLabel}
                className="flex-shrink-0 p-2 rounded-lg text-gray-400 hover:text-primary-600 hover:bg-gray-100 transition-colors"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                </svg>
              </a>
            )}
          </div>
        ))}
      </div>

      <div className="border-t border-gray-200 px-3 py-2.5 flex items-center justify-between gap-3 group/hint relative">
        <span className="text-xs text-gray-400">{hintText}</span>
        <div className="relative flex items-center gap-1.5">
          <button
            type="button"
            className="flex items-center gap-1 text-xs text-gray-500 hover:text-gray-900 transition-colors"
            onClick={onScrollToMap}
          >
            <span>{hintActionText}</span>
            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>
          <div className="absolute bottom-full right-0 mb-2 w-72 bg-gray-900 text-white text-xs rounded-xl shadow-xl border border-white/10 pointer-events-none opacity-0 group-hover/hint:opacity-100 transition-opacity duration-200 z-50 overflow-hidden">
            <img src="/images/tooltips/map_snig.png" alt="" aria-hidden="true" className="w-full h-auto" />
            <p className="px-3 py-2.5 leading-relaxed text-white/80">{hintTooltipText}</p>
            <div className="absolute top-full right-4 border-4 border-transparent border-t-gray-900" />
          </div>
        </div>
      </div>
    </div>
  );
}
