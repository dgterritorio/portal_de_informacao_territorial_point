import React, { useState, useRef, useEffect } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { CatalogVocabularyDto } from '@/lib/catalogApi';
import { CatalogFacets } from '@/utils/catalogSearch';

export interface FilterBarProps {
  // v2 classification filter state
  selectedTiposConteudo: string[];
  selectedSistemasFonte: string[];
  selectedAmbitosTerritoriais: string[];
  selectedTemas: string[];
  selectedPublicosAlvo: string[];

  // Vocabulary options loaded from API
  tiposConteudoOptions: CatalogVocabularyDto[];
  sistemasFonteOptions: CatalogVocabularyDto[];
  ambitosTerritoriaisOptions: CatalogVocabularyDto[];
  temasOptions: CatalogVocabularyDto[];
  publicosAlvoOptions: CatalogVocabularyDto[];

  onTiposConteudoChange: (values: string[]) => void;
  onSistemasFonteChange: (values: string[]) => void;
  onAmbitosTerritoriaisChange: (values: string[]) => void;
  onTemasChange: (values: string[]) => void;
  onPublicosAlvoChange: (values: string[]) => void;

  className?: string;
  variant?: 'default' | 'pill';
  isOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  facets?: CatalogFacets;
}

interface FilterColumnProps {
  title: string;
  options: { value: string; label: string }[];
  selected: string[];
  onToggle: (value: string) => void;
  onSelectAll: () => void;
  onClearAll: () => void;
  selectAllLabel: string;
  clearAllLabel: string;
  dark?: boolean;
  facetCounts?: Record<string, number>;
}

const FilterColumn: React.FC<FilterColumnProps> = ({
  title,
  options,
  selected,
  onToggle,
  onSelectAll,
  onClearAll,
  selectAllLabel,
  clearAllLabel,
  dark = false,
  facetCounts,
}) => (
  <div className="flex-1 min-w-[180px]">
    <div className={`px-4 py-2.5 border-b ${dark ? 'border-white/[0.08]' : 'border-gray-100'} flex items-center justify-between`}>
      <p className={`text-xs font-semibold uppercase tracking-wide ${dark ? 'text-[#9e9aa8]' : 'text-gray-500'}`}>{title}</p>
      <div className="flex gap-2">
        {!facetCounts && (
          <button type="button" onClick={onSelectAll} className={`text-xs ${dark ? 'text-violet-400 hover:text-violet-300' : 'text-primary-600 hover:text-primary-700'}`}>
            {selectAllLabel}
          </button>
        )}
        <button type="button" onClick={onClearAll} className={`text-xs ${dark ? 'text-[#9e9aa8] hover:text-white' : 'text-gray-400 hover:text-gray-600'}`}>
          {clearAllLabel}
        </button>
      </div>
    </div>
    <div className="py-2 max-h-56 overflow-y-auto">
      {options.map((opt) => {
        const count = facetCounts ? (facetCounts[opt.value] ?? 0) : undefined;
        const isSelected = selected.includes(opt.value);
        const dimmed = count !== undefined && count === 0 && !isSelected;
        return (
          <label
            key={opt.value}
            style={dimmed ? { opacity: 0.5 } : undefined}
            className={`flex items-center gap-3 px-4 py-2 ${dark ? 'hover:bg-white/[0.06]' : 'hover:bg-gray-50'} ${dimmed ? 'cursor-not-allowed' : 'cursor-pointer'}`}
          >
            <input
              type="checkbox"
              checked={isSelected}
              onChange={() => !dimmed && onToggle(opt.value)}
              className="w-4 h-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500"
            />
            <span className={`flex-1 text-sm ${dark ? (isSelected ? 'text-white' : 'text-[#ccc9d6]') : 'text-gray-900'}`}>{opt.label}</span>
            {count !== undefined && (
              <span className={`text-xs ${dark ? 'text-[#9e9aa8]' : 'text-gray-400'}`}>{count}</span>
            )}
            {isSelected && count === undefined && (
              <svg className={`w-4 h-4 ${dark ? 'text-violet-400' : 'text-primary-600'} flex-shrink-0`} fill="currentColor" viewBox="0 0 20 20">
                <path
                  fillRule="evenodd"
                  d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                  clipRule="evenodd"
                />
              </svg>
            )}
          </label>
        );
      })}
      {options.length === 0 && (
        <p className={`px-4 py-3 text-sm ${dark ? 'text-[#9e9aa8]' : 'text-gray-400'} italic`}>—</p>
      )}
    </div>
  </div>
);

export const CombinedFiltersMenu: React.FC<FilterBarProps> = ({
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
  onTiposConteudoChange,
  onSistemasFonteChange,
  onAmbitosTerritoriaisChange,
  onTemasChange,
  onPublicosAlvoChange,
  variant = 'default',
  isOpen: controlledIsOpen,
  onOpenChange,
  facets,
}) => {
  const locale = useLocale();
  const t = useTranslations('direction.filters');
  const [internalIsOpen, setInternalIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const isOpen = controlledIsOpen !== undefined ? controlledIsOpen : internalIsOpen;

  const totalSelected =
    selectedTiposConteudo.length +
    selectedSistemasFonte.length +
    selectedAmbitosTerritoriais.length +
    selectedTemas.length +
    selectedPublicosAlvo.length;

  const vocabToOptions = (items: CatalogVocabularyDto[]) =>
    items.map((v) => ({ value: v.value, label: locale === 'en' ? v.labelEn : v.labelPt }));

  const clearAll = () => {
    onTiposConteudoChange([]);
    onSistemasFonteChange([]);
    onAmbitosTerritoriaisChange([]);
    onTemasChange([]);
    onPublicosAlvoChange([]);
  };

  useEffect(() => {
    if (variant === 'pill') return;
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        if (onOpenChange) onOpenChange(false);
        else setInternalIsOpen(false);
      }
    };
    if (isOpen) document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen, variant, onOpenChange]);

  const toggleOption = (value: string, selected: string[], onChange: (v: string[]) => void) => {
    onChange(selected.includes(value) ? selected.filter((v) => v !== value) : [...selected, value]);
  };

  const CLEAR = t('clearAll');
  const SELECT_ALL = t('selectAll');

  if (variant === 'pill') {
    return (
      <div
        className={`filter-pill-panel${isOpen ? ' filter-pill-panel--open' : ''}`}
        inert={!isOpen}
      >
        <div
          role="dialog"
          aria-label={t('title')}
          className="mt-2 bg-white rounded-2xl border border-gray-200 shadow-xl overflow-hidden"
        >
          <div className="px-4 py-3 border-b border-gray-200 flex items-center justify-between">
            <p className="text-[11px] font-bold uppercase tracking-wide text-gray-900">{t('title')}</p>
            {totalSelected > 0 && (
              <button type="button" onClick={clearAll} className="text-xs text-primary-600 hover:text-primary-700">
                {CLEAR}
              </button>
            )}
          </div>
          <div className="flex divide-x divide-gray-100 overflow-x-auto">
            <FilterColumn
              title={t('tipoConteudo')}
              options={vocabToOptions(tiposConteudoOptions)}
              selected={selectedTiposConteudo}
              onToggle={(v) => toggleOption(v, selectedTiposConteudo, onTiposConteudoChange)}
              onSelectAll={() => onTiposConteudoChange(tiposConteudoOptions.map((o) => o.value))}
              onClearAll={() => onTiposConteudoChange([])}
              selectAllLabel={SELECT_ALL}
              clearAllLabel={CLEAR}
              facetCounts={facets?.tipoConteudo}
            />
            <FilterColumn
              title={t('sistemaFonte')}
              options={vocabToOptions(sistemasFonteOptions)}
              selected={selectedSistemasFonte}
              onToggle={(v) => toggleOption(v, selectedSistemasFonte, onSistemasFonteChange)}
              onSelectAll={() => onSistemasFonteChange(sistemasFonteOptions.map((o) => o.value))}
              onClearAll={() => onSistemasFonteChange([])}
              selectAllLabel={SELECT_ALL}
              clearAllLabel={CLEAR}
              facetCounts={facets?.sistemaFonte}
            />
            <FilterColumn
              title={t('ambitoTerritorial')}
              options={vocabToOptions(ambitosTerritoriaisOptions)}
              selected={selectedAmbitosTerritoriais}
              onToggle={(v) => toggleOption(v, selectedAmbitosTerritoriais, onAmbitosTerritoriaisChange)}
              onSelectAll={() => onAmbitosTerritoriaisChange(ambitosTerritoriaisOptions.map((o) => o.value))}
              onClearAll={() => onAmbitosTerritoriaisChange([])}
              selectAllLabel={SELECT_ALL}
              clearAllLabel={CLEAR}
              facetCounts={facets?.ambitoTerritorial}
            />
            <FilterColumn
              title={t('temas')}
              options={vocabToOptions(temasOptions)}
              selected={selectedTemas}
              onToggle={(v) => toggleOption(v, selectedTemas, onTemasChange)}
              onSelectAll={() => onTemasChange(temasOptions.map((o) => o.value))}
              onClearAll={() => onTemasChange([])}
              selectAllLabel={SELECT_ALL}
              clearAllLabel={CLEAR}
              facetCounts={facets?.temas}
            />
            <FilterColumn
              title={t('publicoAlvo')}
              options={vocabToOptions(publicosAlvoOptions)}
              selected={selectedPublicosAlvo}
              onToggle={(v) => toggleOption(v, selectedPublicosAlvo, onPublicosAlvoChange)}
              onSelectAll={() => onPublicosAlvoChange(publicosAlvoOptions.map((o) => o.value))}
              onClearAll={() => onPublicosAlvoChange([])}
              selectAllLabel={SELECT_ALL}
              clearAllLabel={CLEAR}
              facetCounts={facets?.publicoAlvo}
            />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative flex-shrink-0" ref={containerRef}>
      <button
        type="button"
        onClick={() => {
          const newOpen = !isOpen;
          if (onOpenChange) onOpenChange(newOpen);
          else setInternalIsOpen(newOpen);
        }}
        className="flex items-center gap-1.5 pl-3 pr-2 py-4 text-sm font-medium text-gray-600 hover:text-primary-600 transition-colors border-r border-gray-200 w-[100px]"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z" />
        </svg>
        <span>{t('title')}</span>
        {totalSelected > 0 && (
          <span className="bg-primary-600 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
            {totalSelected}
          </span>
        )}
        <svg className={`w-3.5 h-3.5 transition-transform ${isOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {isOpen && (
        <div className="absolute top-full left-0 mt-2 bg-white rounded-xl shadow-xl border border-gray-200 z-50 overflow-hidden" style={{ minWidth: '1050px' }}>
          <div className="px-4 py-3 bg-gray-50 border-b border-gray-200 flex items-center justify-between">
            <p className="text-sm font-semibold text-gray-700">{t('title')}</p>
            {totalSelected > 0 && (
              <button type="button" onClick={clearAll} className="text-xs text-gray-500 hover:text-gray-700 underline">
                {CLEAR}
              </button>
            )}
          </div>
          <div className="flex divide-x divide-gray-100">
            <FilterColumn
              title={t('tipoConteudo')}
              options={vocabToOptions(tiposConteudoOptions)}
              selected={selectedTiposConteudo}
              onToggle={(v) => toggleOption(v, selectedTiposConteudo, onTiposConteudoChange)}
              onSelectAll={() => onTiposConteudoChange(tiposConteudoOptions.map((o) => o.value))}
              onClearAll={() => onTiposConteudoChange([])}
              selectAllLabel={SELECT_ALL}
              clearAllLabel={CLEAR}
              facetCounts={facets?.tipoConteudo}
            />
            <FilterColumn
              title={t('sistemaFonte')}
              options={vocabToOptions(sistemasFonteOptions)}
              selected={selectedSistemasFonte}
              onToggle={(v) => toggleOption(v, selectedSistemasFonte, onSistemasFonteChange)}
              onSelectAll={() => onSistemasFonteChange(sistemasFonteOptions.map((o) => o.value))}
              onClearAll={() => onSistemasFonteChange([])}
              selectAllLabel={SELECT_ALL}
              clearAllLabel={CLEAR}
              facetCounts={facets?.sistemaFonte}
            />
            <FilterColumn
              title={t('ambitoTerritorial')}
              options={vocabToOptions(ambitosTerritoriaisOptions)}
              selected={selectedAmbitosTerritoriais}
              onToggle={(v) => toggleOption(v, selectedAmbitosTerritoriais, onAmbitosTerritoriaisChange)}
              onSelectAll={() => onAmbitosTerritoriaisChange(ambitosTerritoriaisOptions.map((o) => o.value))}
              onClearAll={() => onAmbitosTerritoriaisChange([])}
              selectAllLabel={SELECT_ALL}
              clearAllLabel={CLEAR}
              facetCounts={facets?.ambitoTerritorial}
            />
            <FilterColumn
              title={t('temas')}
              options={vocabToOptions(temasOptions)}
              selected={selectedTemas}
              onToggle={(v) => toggleOption(v, selectedTemas, onTemasChange)}
              onSelectAll={() => onTemasChange(temasOptions.map((o) => o.value))}
              onClearAll={() => onTemasChange([])}
              selectAllLabel={SELECT_ALL}
              clearAllLabel={CLEAR}
              facetCounts={facets?.temas}
            />
            <FilterColumn
              title={t('publicoAlvo')}
              options={vocabToOptions(publicosAlvoOptions)}
              selected={selectedPublicosAlvo}
              onToggle={(v) => toggleOption(v, selectedPublicosAlvo, onPublicosAlvoChange)}
              onSelectAll={() => onPublicosAlvoChange(publicosAlvoOptions.map((o) => o.value))}
              onClearAll={() => onPublicosAlvoChange([])}
              selectAllLabel={SELECT_ALL}
              clearAllLabel={CLEAR}
              facetCounts={facets?.publicoAlvo}
            />
          </div>
        </div>
      )}
    </div>
  );
};

export const FilterBar: React.FC<FilterBarProps> = (props) => <CombinedFiltersMenu {...props} />;