import React, { useState, useEffect, useMemo } from 'react';
import { useLogo } from '@/contexts/LogoContext';
import Head from 'next/head';
import { GetServerSidePropsContext } from 'next';
import { useTranslations } from 'next-intl';
import Fuse from 'fuse.js';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { AgoraHeader } from '@/components/AgoraHeader';
import { Footer } from '@/components/Footer';
import { FeedbackModal } from '@/components/FeedbackModal';
import {
  Indicator,
  OotuIndicatorsResponse,
  OotuIndicatorInfo,
  OotuIndicatorAi,
  OotuLocationsResponse,
  OotuYearsResponse,
  OotuHistoryResponse,
  OotuLocation,
  extractUnit,
  formatValue,
} from '@/types/observatorio';
import { getI18nProps } from '@/lib/i18n';
import { loadRuntimeConfig } from '@/lib/runtimeConfig';
import { useSavedIndicators } from '@/hooks/useSavedIndicators';

type SortField = 'publicId' | 'name' | 'latestValue';
type PanelTab = 'overview' | 'ai' | 'data';

// ── Animated Ellipsis Component ────────────────────────────────
function AnimatedEllipsis() {
  const [dots, setDots] = useState(1);

  useEffect(() => {
    const interval = setInterval(() => {
      setDots(prev => (prev % 3) + 1);
    }, 400);
    return () => clearInterval(interval);
  }, []);

  return (
    <span className="inline-block w-5 text-left text-gray-400 text-xs">
      {'.'.repeat(dots)}
    </span>
  );
}

// ── Table Row Component ────────────────────────────────────────
interface IndicatorRowProps {
  indicator: Indicator;
  onClick: () => void;
  isSelected: boolean;
  rowIndex: number;
  isLoading?: boolean;
  isSaved?: boolean;
  isAuthenticated?: boolean;
  onToggleSave?: (e: React.MouseEvent) => void;
}

function IndicatorRow({ indicator, onClick, isSelected, rowIndex, isLoading, isSaved, isAuthenticated, onToggleSave }: IndicatorRowProps) {
  const rowBg = rowIndex % 2 === 0 ? 'bg-primary-100 hover:bg-primary-50' : 'bg-white hover:bg-secondary-50';

  return (
    <div
      data-testid="indicator-item"
      onClick={onClick}
      className={`
        grid grid-cols-[56px_1fr_32px] items-center gap-4 px-8 py-4
        border-b border-gray-200 cursor-pointer transition-colors
        ${isSelected ? 'bg-primary-600 text-white' : rowBg}
      `}
    >
      <span className={`text-xs ${isSelected ? 'text-white/45' : 'text-gray-500'}`}>
        {indicator.publicId}
      </span>
      
      <span className="text-[14px] leading-tight pr-4">
        {indicator.name}
      </span>

      {/* Star / save button */}
      <div className="text-center">
        {isAuthenticated && onToggleSave ? (
          <button
            onClick={onToggleSave}
            title={isSaved ? 'Remove from saved' : 'Save indicator'}
            className={`text-base transition-colors leading-none ${
              isSaved
                ? (isSelected ? 'text-yellow-300' : 'text-yellow-500')
                : (isSelected ? 'text-white/55 hover:text-white/60' : 'text-gray-300 hover:text-yellow-400')
            }`}
          >
            {isSaved ? '★' : '☆'}
          </button>
        ) : (
          <span />
        )}
      </div>
    </div>
  );
}

// ── Detail Panel Component ─────────────────────────────────────
interface DetailPanelProps {
  indicator: Indicator | null;
  onClose: () => void;
  loadingIndicatorIds: Set<number>;
  apiBaseUrl: string;
  isSaved?: boolean;
  isAuthenticated?: boolean;
  onToggleSave?: () => void;
}

function DetailPanel({ indicator, onClose, loadingIndicatorIds, apiBaseUrl, isSaved, isAuthenticated, onToggleSave }: DetailPanelProps) {
  const t = useTranslations('observatorioPage');
  const maxValue = indicator?.timeSeries ? Math.max(...indicator.timeSeries.map(p => p.value)) : 1;
  const isOpen = indicator !== null;

  const [activeTab, setActiveTab] = useState<PanelTab>('overview');
  const [years, setYears] = useState<string[]>([]);
  const [locations, setLocations] = useState<OotuLocation[]>([]);
  const [selectedYear, setSelectedYear] = useState<string>('');
  const [selectedLocation, setSelectedLocation] = useState<string>('');
  const [aiAnalysis, setAiAnalysis] = useState<OotuIndicatorAi | null>(null);
  const [loadingAi, setLoadingAi] = useState(false);
  const [loadingYears, setLoadingYears] = useState(false);
  const [loadingLocations, setLoadingLocations] = useState(false);

  // Reset panel state when indicator changes
  useEffect(() => {
    if (!indicator || !apiBaseUrl) {
      setYears([]);
      setLocations([]);
      setSelectedYear('');
      setSelectedLocation('');
      setAiAnalysis(null);
      setActiveTab('overview');
      return;
    }

    const id = indicator.id;

    // Fetch available years
    setLoadingYears(true);
    fetch(`${apiBaseUrl}/api/observatorio/indicators/${id}/years`)
      .then(res => res.ok ? res.json() as Promise<OotuYearsResponse> : null)
      .then(data => {
        const list = data?.years ?? [];
        setYears(list);
        setSelectedYear(list[0] ?? '');
      })
      .catch(() => setYears([]))
      .finally(() => setLoadingYears(false));

    // Fetch AI analysis using the indicator's latest year and default location
    const aiYear = indicator.latestYear ?? new Date().getFullYear().toString();
    setLoadingAi(true);
    setAiAnalysis(null);
    fetch(`${apiBaseUrl}/api/observatorio/indicators/${id}/ai?year=${encodeURIComponent(aiYear)}&location=gg_concelhos`)
      .then(res => res.ok ? res.json() as Promise<OotuIndicatorAi> : null)
      .then(data => setAiAnalysis(data))
      .catch(() => setAiAnalysis(null))
      .finally(() => setLoadingAi(false));
  // eslint-disable-next-line react-hooks/exhaustive-deps -- only re-fetch when indicator ID changes, not on object reference change
  }, [indicator?.id, apiBaseUrl]);

  // Fetch locations when a year is selected
  useEffect(() => {
    if (!indicator || !selectedYear || !apiBaseUrl) {
      setLocations([]);
      setSelectedLocation('');
      return;
    }

    setLoadingLocations(true);
    fetch(`${apiBaseUrl}/api/observatorio/indicators/${indicator.id}/locations?year=${encodeURIComponent(selectedYear)}`)
      .then(res => res.ok ? res.json() as Promise<OotuLocationsResponse> : null)
      .then(data => {
        const list = data?.locations ?? [];
        setLocations(list);
        setSelectedLocation(list[0]?.group ?? '');
      })
      .catch(() => setLocations([]))
      .finally(() => setLoadingLocations(false));
  // eslint-disable-next-line react-hooks/exhaustive-deps -- only re-fetch when indicator ID changes, not on object reference change
  }, [indicator?.id, selectedYear, apiBaseUrl]);

  const csvDownloadUrl = indicator && selectedYear && selectedLocation
    ? `${apiBaseUrl}/api/observatorio/indicators/${indicator.id}/facts/csv?year=${encodeURIComponent(selectedYear)}&location=${encodeURIComponent(selectedLocation)}`
    : null;

  return (
    <div
      className={`
        flex-shrink-0 bg-primary-600 text-white overflow-y-auto
        transition-all duration-300 ease-in-out
        ${isOpen ? 'w-[40%] opacity-100' : 'w-0 opacity-0 overflow-hidden'}
      `}
      style={{ minHeight: '500px' }}
    >
      {indicator && (
        <div className="w-full">
          {/* Panel Header */}
          <div className="sticky top-0 z-10 bg-primary-600 px-5 pt-5 pb-4 border-b border-white/10">
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1 min-w-0">
                <div className="text-[9px] text-white/60 uppercase tracking-widest mb-1.5">
                  {t('panel.indicator')} {indicator.publicId}
                </div>
                <h2 className="font-sans text-sm font-medium leading-snug text-white">
                  {indicator.name}
                </h2>
              </div>
              <button
                onClick={onClose}
                className="flex-shrink-0 mt-0.5 text-white/55 hover:text-white/90 transition-colors text-lg leading-none"
                aria-label={t('panel.close')}
              >
                ×
              </button>
            </div>
            <div className="mt-3 flex items-center justify-between gap-3">

              {/* Save / Remove button */}
              {isAuthenticated && onToggleSave && (
                <button
                  onClick={onToggleSave}
                  title={isSaved ? t('removeIndicator') : t('saveIndicator')}
                  className={`flex-shrink-0 flex items-center gap-1 text-[9px] uppercase tracking-wider transition-colors px-2 py-1 rounded ${
                    isSaved
                      ? 'bg-yellow-500/20 text-yellow-300 hover:bg-yellow-500/30'
                      : 'bg-white/10 text-white/60 hover:text-white/90 hover:bg-white/15'
                  }`}
                >
                  <span className="text-sm leading-none">{isSaved ? '★' : '☆'}</span>
                  {isSaved ? t('removeIndicator') : t('saveIndicator')}
                </button>
              )}
              {!isAuthenticated && (
                <span className="text-[12px] text-white/55 italic">{t('loginToSave')}</span>
              )}
            </div>

            {/* Tabs */}
            <div className="flex gap-0 mt-4 border-b border-white/10 -mx-5 px-5">
              {(['overview', 'ai', 'data'] as PanelTab[]).map(tab => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`text-[12px] uppercase tracking-wider pb-2 px-2 mr-1 border-b-2 transition-colors ${
                    activeTab === tab
                      ? 'border-white/70 text-white/90'
                      : 'border-transparent text-white/55 hover:text-white/80'
                  }`}
                >
                  {tab === 'overview' && t('panel.tabOverview')}
                  {tab === 'ai' && t('panel.tabAi')}
                  {tab === 'data' && t('panel.tabData')}
                </button>
              ))}
            </div>
          </div>

          {/* Panel Body */}
          <div className="px-5 py-5 space-y-6">

            {/* ── Overview Tab ── */}
            {activeTab === 'overview' && (
              <>
                {/* Key Metrics */}
                <div>
                  <div className="text-[11px] uppercase tracking-widest text-white/55 mb-3">
                    {t('panel.values')}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="bg-white/5 rounded-lg p-3 min-w-0">
                      <div className="text-[12px] uppercase tracking-wider text-white/60 mb-1.5">
                        {indicator.latestYear || t('panel.latest')}
                      </div>
                      <div className="font-heading text-xl font-medium tabular-nums break-all leading-tight">
                        {indicator.latestValue != null
                          ? formatValue(indicator.latestValue)
                          : <span className="text-white/55 text-base">—</span>
                        }
                      </div>
                      {indicator.unit && (
                        <div className="text-[12px] text-white/55 mt-1">{indicator.unit}</div>
                      )}
                    </div>

                    {indicator.trend != null ? (
                      <div className="bg-white/5 rounded-lg p-3 min-w-0">
                        <div className="text-[12px] uppercase tracking-wider text-white/60 mb-1.5">
                          {t('panel.variation')}
                        </div>
                        <div className={`font-heading text-xl font-medium tabular-nums ${indicator.trend.up ? 'text-emerald-400' : 'text-red-400'}`}>
                          {indicator.trend.up ? '+' : ''}{indicator.trend.percent}%
                        </div>
                        <div className="text-[12px] text-white/55 mt-1">{t('panel.vsPrevious')}</div>
                      </div>
                    ) : (
                      <div className="bg-white/5 rounded-lg p-3 flex items-center justify-center">
                        <span className="text-[12px] text-white/50 uppercase tracking-wider">{t('panel.noData')}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Sparkline */}
                <div>
                  <div className="text-[11px] uppercase tracking-widest text-white/55 mb-3">
                    {t('panel.evolution')}
                  </div>
                  {indicator.timeSeries && indicator.timeSeries.length > 0 ? (
                    <>
                      <div className="flex items-end gap-0.5 h-12 rounded overflow-hidden bg-white/3 px-1 pt-1">
                        {indicator.timeSeries.map((point, i) => {
                          const height = Math.max(4, Math.round((point.value / maxValue) * 44));
                          const isLast = i === indicator.timeSeries!.length - 1;
                          return (
                            <div
                              key={i}
                              className={`flex-1 rounded-t transition-all ${isLast ? 'bg-white/80' : 'bg-white/20 hover:bg-white/35'}`}
                              style={{ height: `${height}px` }}
                              title={`${point.year}: ${formatValue(point.value)}`}
                            />
                          );
                        })}
                      </div>
                      <div className="flex gap-0.5 mt-1">
                        {indicator.timeSeries.map((point, i) => {
                          const total = indicator.timeSeries!.length;
                          const showLabel = total <= 5 || i === 0 || i === total - 1 || i % 2 === 0;
                          return (
                            <div key={i} className="flex-1 text-[11px] text-white/55 text-center">
                              {showLabel ? point.year : ''}
                            </div>
                          );
                        })}
                      </div>
                    </>
                  ) : (
                    <div className="h-12 rounded bg-white/3 flex items-center justify-center">
                      <span className="text-[12px] text-white/50 uppercase tracking-wider">{t('panel.noTimeSeries')}</span>
                    </div>
                  )}
                </div>

                {/* Metadata rows */}
                {indicator.trend != null ? (
                    <div>
                      <div className="text-[11px] uppercase tracking-widest text-white/55 mb-3">
                        {t('panel.metadata')}
                      </div>
                      <div className="divide-y divide-white/5">
                        {indicator.trend && (
                        <div className="flex justify-between py-2.5">
                          <span className={`text-[12px] ${indicator.trend.up ? 'text-emerald-400' : 'text-red-400'}`}>
                            {indicator.trend.up ? t('panel.trendIncreasing') : t('panel.trendDecreasing')}
                          </span>
                        </div>
                        )}
                      </div>
                    </div>
                ) : (
                    <div>
                      <div className="text-[11px] uppercase tracking-widest text-white/55 mb-3">
                        {t('panel.metadata')}
                      </div>
                      <div className="divide-y divide-white/5">
                        <span className={`text-[12px] text-white/50}`}>
                            {t('panel.noData')}
                          </span>
                      </div>
                    </div>
                )}

                {/* CTA Button */}
                <a
                  href={indicator.exploreUrl || `https://ootu.dgterritorio.gov.pt/explorar-indicadores/${indicator.id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block w-full py-2.5 bg-white/10 hover:bg-white/20 text-white/80 hover:text-white rounded text-center transition-all text-xs font-medium tracking-wide"
                >
                  {t('panel.openInObservatorio')}
                </a>
              </>
            )}

            {/* ── AI Tab ── */}
            {activeTab === 'ai' && (
              <div>
                <div className="text-[11px] uppercase tracking-widest text-white/55 mb-3">
                  {t('panel.aiAnalysis')}
                </div>
                {loadingAi ? (
                  <div className="space-y-1.5">
                    <div className="h-2 bg-white/8 rounded w-full" />
                    <div className="h-2 bg-white/8 rounded w-4/5" />
                    <div className="h-2 bg-white/8 rounded w-3/5" />
                    <div className="h-2 bg-white/5 rounded w-full mt-3" />
                    <div className="h-2 bg-white/5 rounded w-3/4" />
                    <div className="h-2 bg-white/5 rounded w-2/3" />
                    <p className="text-[11px] text-white/50 mt-3 uppercase tracking-wider">{t('panel.loadingDescription')}</p>
                  </div>
                ) : aiAnalysis ? (
                  <>
                    <div className="text-[11px] text-white/55 mb-3 uppercase tracking-wider">
                      {t('panel.aiRefYear')}: {aiAnalysis.year}
                    </div>
                    <div className="text-[13px] leading-relaxed text-white/55 prose prose-invert prose-sm max-w-none
                      prose-headings:text-white/75 prose-headings:font-medium prose-headings:mb-2 prose-headings:mt-3
                      prose-p:my-2 prose-p:text-white/55
                      prose-a:text-blue-300 prose-a:underline
                      prose-strong:text-white/75 prose-strong:font-semibold
                      prose-ul:my-2 prose-ul:text-white/55 prose-ul:list-disc prose-ul:pl-4
                      prose-li:my-0.5
                    ">
                      <ReactMarkdown remarkPlugins={[remarkGfm]}>
                        {aiAnalysis.analysis}
                      </ReactMarkdown>
                    </div>
                  </>
                ) : (
                  <p className="text-[12px] text-white/60 italic">
                    {t('panel.noAiAvailable') || 'Análise IA não disponível'}
                  </p>
                )}
              </div>
            )}

            {/* ── Data Tab ── */}
            {activeTab === 'data' && (
              <div className="space-y-5">
                {/* Year selector */}
                <div>
                  <label className="block text-[11px] uppercase tracking-widest text-white/55 mb-2">
                    {t('panel.year')}
                  </label>
                  {loadingYears ? (
                    <div className="h-8 bg-white/5 rounded animate-pulse" />
                  ) : years.length > 0 ? (
                    <select
                      value={selectedYear}
                      onChange={e => setSelectedYear(e.target.value)}
                      className="w-full bg-white/10 border border-white/15 rounded px-3 py-2 text-xs text-white/80 focus:outline-none focus:border-white/30"
                    >
                      {years.map(y => (
                        <option key={y} value={y} className="text-gray-900">{y}</option>
                      ))}
                    </select>
                  ) : (
                    <p className="text-[12px] text-white/60 italic">{t('panel.noYears') || 'Sem anos disponíveis'}</p>
                  )}
                </div>

                {/* Location selector */}
                <div>
                  <label className="block text-[11px] uppercase tracking-widest text-white/55 mb-2">
                    {t('panel.location')}
                  </label>
                  {loadingLocations ? (
                    <div className="h-8 bg-white/5 rounded animate-pulse" />
                  ) : locations.length > 0 ? (
                    <select
                      value={selectedLocation}
                      onChange={e => setSelectedLocation(e.target.value)}
                      className="w-full bg-white/10 border border-white/15 rounded px-3 py-2 text-xs text-white/80 focus:outline-none focus:border-white/30"
                    >
                      {locations.map(loc => (
                        <option key={loc.group} value={loc.group} className="text-gray-900">{loc.label}</option>
                      ))}
                    </select>
                  ) : selectedYear ? (
                    <p className="text-[12px] text-white/60 italic">{t('panel.noLocations') || 'Sem localizações disponíveis'}</p>
                  ) : (
                    <p className="text-[12px] text-white/55 italic">{t('panel.selectYearFirst') || 'Selecione um ano primeiro'}</p>
                  )}
                </div>

                {/* CSV Download */}
                <div>
                  <div className="text-[11px] uppercase tracking-widest text-white/55 mb-2">
                    {t('panel.export')}
                  </div>
                  {csvDownloadUrl ? (
                    <a
                      href={csvDownloadUrl}
                      download
                      className="flex items-center justify-center gap-2 w-full py-2.5 bg-white/10 hover:bg-white/20 text-white/80 hover:text-white rounded text-center transition-all text-xs font-medium tracking-wide"
                    >
                      <span>↓</span>
                      {t('panel.downloadCsv') || 'Descarregar CSV'}
                    </a>
                  ) : (
                    <div className="w-full py-2.5 bg-white/5 text-white/55 rounded text-center text-xs tracking-wide cursor-not-allowed">
                      {t('panel.downloadCsv') || 'Descarregar CSV'}
                    </div>
                  )}
                  <p className="text-[11px] text-white/55 mt-2">
                    {t('panel.exportHint') || 'Selecione ano e localização para exportar os dados em CSV'}
                  </p>
                </div>

                {/* External link */}
                <a
                  href={indicator.exploreUrl || `https://ootu.dgterritorio.gov.pt/explorar-indicadores/${indicator.id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block w-full py-2.5 bg-white/10 hover:bg-white/20 text-white/80 hover:text-white rounded text-center transition-all text-xs font-medium tracking-wide"
                >
                  {t('panel.openInObservatorio')}
                </a>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Main Page Component ────────────────────────────────────────
export default function ObservatorioPage() {
  const t = useTranslations('observatorioPage');
  const tSearch = useTranslations('search');
  const { isAuthenticated, savedIndicators, saveIndicator, removeIndicator, isIndicatorSaved } = useSavedIndicators();
  const [feedbackModalOpen, setFeedbackModalOpen] = useState(false);
  const { setLogoSrc } = useLogo();
  useEffect(() => {
    setLogoSrc('/images/logos/OOTU Ativo 11@300x.png');
    return () => setLogoSrc(null);
  }, [setLogoSrc]);

  const [apiBaseUrl, setApiBaseUrl] = useState('');
  const [indicators, setIndicators] = useState<Indicator[]>([]);
  const [loadingIndicators, setLoadingIndicators] = useState(true);
  const [indicatorsError, setIndicatorsError] = useState(false);
  const [selectedIndicator, setSelectedIndicator] = useState<Indicator | null>(null);
  const [query, setQuery] = useState('');
  const [sortField, setSortField] = useState<SortField>('publicId');
  const [sortDirection, setSortDirection] = useState<1 | -1>(-1);
  const [currentPage, setCurrentPage] = useState(1);
  const [loadingIndicatorIds, setLoadingIndicatorIds] = useState<Set<number>>(new Set());
  const [onlySaved, setOnlySaved] = useState(false);

  const PAGE_SIZE = 10;

  const handleClear = () => {
    setQuery('');
  };

  // Fuse search
  const fuse = useMemo(
    () => new Fuse(indicators, { keys: ['name', 'descr', 'publicId'], threshold: 0.4, ignoreLocation: true }),
    [indicators]
  );

  // Apply filters and sorting
  const filteredAndSortedIndicators: Indicator[] = useMemo(() => {
    let result: Indicator[] = query.trim() ? fuse.search(query).map((r) => r.item) : indicators;

    // Only-saved filter
    if (onlySaved) {
      const savedIds = new Set(savedIndicators.map(s => s.indicatorId));
      result = result.filter(ind => savedIds.has(ind.id));
    }

    // Sort
    result = [...result].sort((a, b) => {
      const aVal = a[sortField] ?? '';
      const bVal = b[sortField] ?? '';
      if (typeof aVal === 'string' && typeof bVal === 'string') {
        return aVal.localeCompare(bVal) * sortDirection;
      }
      return ((aVal as number) - (bVal as number)) * sortDirection;
    });

    return result;
  }, [indicators, query, sortField, sortDirection, fuse, onlySaved, savedIndicators]);

  // Pagination
  const totalPages = Math.max(1, Math.ceil(filteredAndSortedIndicators.length / PAGE_SIZE));
  const visibleIndicators = useMemo((): Indicator[] => {
    return filteredAndSortedIndicators.slice(
      (currentPage - 1) * PAGE_SIZE,
      currentPage * PAGE_SIZE
    );
  }, [filteredAndSortedIndicators, currentPage]);

  // Reset page when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [query, sortField, sortDirection, onlySaved]);

  // Load runtime config once
  useEffect(() => {
    loadRuntimeConfig().then(config => setApiBaseUrl(config.apiBaseUrl)).catch(() => {});
  }, []);

  // Fetch indicator list on mount (after apiBaseUrl is resolved)
  useEffect(() => {
    if (!apiBaseUrl) return;

    (async () => {
      try {
        const res = await fetch(`${apiBaseUrl}/api/observatorio/indicators`);
        if (!res.ok) throw new Error(`${res.status}`);
        const json: OotuIndicatorsResponse = await res.json();
        const indicatorList: Indicator[] = (json.indicators ?? []).map(ind => ({
          ...ind,
          unit: extractUnit(ind.name) ?? undefined,
        }));
        setIndicators(indicatorList);
      } catch {
        setIndicatorsError(true);
      } finally {
        setLoadingIndicators(false);
      }
    })();
  }, [apiBaseUrl]);

  // Fetch /info and /history for visible indicators (with 1.5s debounce)
  useEffect(() => {
    if (!apiBaseUrl || loadingIndicators || indicatorsError || visibleIndicators.length === 0) return;

    // Only fetch for indicators on the CURRENT page that need data
    const indicatorIdsToFetch = visibleIndicators
      .filter(ind => !ind.descr || !ind.latestValue)
      .map(ind => ind.id);

    if (indicatorIdsToFetch.length === 0) return;

    // Set loading state for these indicators
    setLoadingIndicatorIds(new Set(indicatorIdsToFetch));

    // Debounce: wait 1.5s before fetching
    const timeoutId = setTimeout(() => {
      (async () => {
        try {
          const dataPromises = indicatorIdsToFetch.map(async (id) => {
            try {
              const [infoRes, histRes] = await Promise.all([
                fetch(`${apiBaseUrl}/api/observatorio/indicators/${id}/info`),
                fetch(`${apiBaseUrl}/api/observatorio/indicators/${id}/history`)
              ]);

              const info: OotuIndicatorInfo | null = infoRes.ok ? await infoRes.json() : null;
              const hist: OotuHistoryResponse | null = histRes.ok ? await histRes.json() : null;

              const descr = info?.description ?? null;

              const timeSeries = (hist?.cells ?? [])
                .map(cell => ({ year: String(cell.year), value: cell.value }))
                .sort((a, b) => parseInt(a.year) - parseInt(b.year));

              const latest = timeSeries[timeSeries.length - 1];
              const latestValue = latest?.value;
              const latestYear = latest?.year;

              const prev = timeSeries[timeSeries.length - 2];
              const trend = prev && latest ? {
                percent: parseFloat(((latest.value - prev.value) / Math.abs(prev.value) * 100).toFixed(1)),
                up: latest.value >= prev.value
              } : undefined;

              return { id, descr, timeSeries, latestValue, latestYear, trend, exploreUrl: info?.exploreUrl, unit: info?.symbol };
            } catch (err) {
              console.warn(`Failed to fetch data for indicator ${id}:`, err);
              return null;
            }
          });

          const results = await Promise.all(dataPromises);
          
          setIndicators(prev =>
            prev.map(ind => {
              const result = results.find(r => r?.id === ind.id);
              if (!result) return ind;
              return {
                ...ind,
                descr: result.descr ?? ind.descr,
                timeSeries: result.timeSeries,
                latestValue: result.latestValue,
                latestYear: result.latestYear,
                trend: result.trend,
                exploreUrl: result.exploreUrl,
                unit: result.unit ?? ind.unit
              };
            })
          );

          // Update selectedIndicator if it's among the fetched ones
          setSelectedIndicator(prev => {
            if (!prev) return null;
            const result = results.find(r => r?.id === prev.id);
            if (!result) return prev;
            return {
              ...prev,
              descr: result.descr ?? prev.descr,
              timeSeries: result.timeSeries,
              latestValue: result.latestValue,
              latestYear: result.latestYear,
              trend: result.trend,
              exploreUrl: result.exploreUrl
            };
          });
        } finally {
          setLoadingIndicatorIds(new Set());
        }
      })();
    }, 1500);

    // Cleanup: cancel timeout if dependencies change before 1.5s
    return () => clearTimeout(timeoutId);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- only re-fetch on count change, not on array reference change
  }, [visibleIndicators.length, currentPage, loadingIndicators, indicatorsError, apiBaseUrl]);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(prev => prev * -1 as 1 | -1);
    } else {
      setSortField(field);
      setSortDirection(1);
    }
  };

  const handleRowClick = (indicator: Indicator) => {
    setSelectedIndicator(indicator);
  };

  const handleClosePanel = () => {
    setSelectedIndicator(null);
  };

  // Snapshot before JSX — avoids TypeScript narrowing selectedIndicator to null
  // inside the false branch of the ternary, which causes "never" type errors.
  const selectedId = selectedIndicator?.id ?? null;

  return (
    <>
      <Head>
        <title>{t('pageTitle')}</title>
        <meta name="description" content={t('heroDescription')} />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="/favicon.ico" />
      </Head>

      <div className="flex flex-col bg-white">
        <AgoraHeader />

        {/* ── Hero ───────────────────────────────────────────────── */}
        <div data-hero-section className="print:hidden -mt-[100px] relative bg-gray-900 text-white pt-[100px] pb-10">
          <img
            src="/images/bg/mare.webp"
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover pointer-events-none"
          />
          <div className="absolute inset-0 bg-black/15 backdrop-blur-sm pointer-events-none" />
          <div className="absolute top-0 left-0 right-0 h-[220px] bg-gradient-to-b from-black/70 to-transparent pointer-events-none z-[1]" />

          {/* Hero Text - centered */}
          <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col items-center text-center gap-6">
              <h1 className="text-xl md:text-3xl text-white max-w-3xl mx-auto drop-shadow-[0_1px_4px_rgba(0,0,0,0.6)]">
                {t('subtitle')}
              </h1>
              <div>
                <p className="text-gray-200 text-base md:text-lg max-w-3xl leading-relaxed drop-shadow-[0_1px_4px_rgba(0,0,0,0.6)]">
                  {t('heroDescription')}
                </p>
              </div>
              <a
                href="https://ootu.dgterritorio.gov.pt/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block mt-2 px-6 py-2.5 bg-white/20 hover:bg-white/30 text-white border border-white/30 rounded-full text-sm font-medium tracking-wide transition-all"
              >
                {t('exploreOnOotu')}
              </a>
            </div>
          </div>

          {/* ── Floating Search Card ──────────────────────────────── */}
          <div className="relative z-20 px-4 sm:px-6 lg:px-8 mt-8">
            <div className="max-w-3xl mx-auto">
              <div className="rounded-full bg-white/15 backdrop-blur-xl shadow-[0_8px_32px_rgba(0,0,0,0.15)] p-1.5">
                <div className="flex items-center bg-white rounded-full pl-5 pr-1.5 py-1.5 gap-2">
                  <div className="relative flex-1 min-w-0">
                    <input
                      data-testid="observatorio-search"
                      type="text"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder={t('searchPlaceholder')}
                      aria-label={t('searchPlaceholder')}
                      className="w-full pr-7 py-2 text-sm bg-transparent outline-none text-gray-700 placeholder-gray-400"
                    />
                    {query && (
                      <button
                        onClick={handleClear}
                        className="absolute right-1 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                        aria-label={t('search.clearSearch') || 'Clear search'}
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                      </button>
                    )}
                  </div>
                  {isAuthenticated && savedIndicators.length > 0 && (
                    <button
                      onClick={() => setOnlySaved(prev => !prev)}
                      className={`flex-shrink-0 flex items-center gap-1.5 text-xs px-3 py-2 rounded-full border transition-colors whitespace-nowrap ${
                        onlySaved
                          ? 'bg-yellow-50 border-yellow-300 text-yellow-700'
                          : 'border-gray-200 text-gray-500 hover:bg-gray-50 hover:text-gray-700'
                      }`}
                    >
                      <span>{onlySaved ? '★' : '☆'}</span>
                      {t('filter.onlySaved')}
                    </button>
                  )}
                  <div className="flex-shrink-0 w-10 h-10 rounded-full bg-primary-600 flex items-center justify-center text-white">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                    </svg>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* ── Indicators Available Info ── (below the search bar) */}
          <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-4 print:hidden">
            <div className="text-center text-sm text-gray-300">
              <span className="font-heading text-2xl font-bold text-white mr-2">
                {filteredAndSortedIndicators.length}
              </span>
              {t('hero.indicatorsAvailable')}
            </div>
          </div>
        </div>

        {/* ── Saved Indicators Quick-Access Bar ──────────────────── */}
        {isAuthenticated && savedIndicators.length > 0 && (
          <div className="print:hidden bg-primary-50 border-b border-primary-100">
            <div className="max-w-7xl mx-auto px-8 py-2.5 flex items-center gap-3 flex-wrap">
              <span className="text-[9px] uppercase tracking-widest text-primary-600 whitespace-nowrap font-medium">
                {t('savedTitle')}
              </span>
              {savedIndicators.map(saved => {
                const ind = indicators.find(i => i.id === saved.indicatorId);
                return (
                  <button
                    key={saved.id}
                    onClick={() => {
                      const found = indicators.find(i => i.id === saved.indicatorId);
                      if (found) setSelectedIndicator(found);
                    }}
                    className="flex items-center gap-1 px-2.5 py-1 bg-primary-100 hover:bg-primary-200 text-primary-800 rounded-full text-[12px] transition-colors leading-none"
                  >
                    <span className="text-yellow-600">★</span>
                    <span>{ind?.name ?? saved.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* ── Content Area ───────────────────────────────────────── */}
        <div className="flex">

          {/* Table — always visible, shrinks when panel is open */}
          <div className="flex-1 min-w-0 overflow-x-auto">
            <div className="bg-white min-w-[600px]">
              {/* Table Header */}
              <div className="grid grid-cols-[56px_1fr_32px] items-center gap-4 px-8 py-2.5 border-b border-gray-200">
                <button
                  onClick={() => handleSort('publicId')}
                  className="text-[11px] uppercase tracking-wider text-gray-500 hover:text-gray-900 text-left"
                >
                  {t('table.headerId')} {sortField === 'publicId' && (sortDirection === 1 ? '▴' : '▾')}
                </button>
                <button
                  onClick={() => handleSort('name')}
                  className="text-[11px] uppercase tracking-wider text-gray-500 hover:text-gray-900 text-left"
                >
                  {t('table.headerName')} {sortField === 'name' && (sortDirection === 1 ? '▴' : '▾')}
                </button>
                <div className="text-[11px] uppercase tracking-wider text-gray-500 text-center">
                  {isAuthenticated ? '★' : ''}
                </div>
              </div>

              {/* Table Body */}
              <div data-testid="indicator-list" className="min-h-[500px]">
                {loadingIndicators ? (
                  <div className="flex items-center justify-center py-32">
                    <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-gray-900" />
                  </div>
                ) : indicatorsError ? (
                  <div className="max-w-2xl mx-auto mt-16 rounded-lg bg-red-50 border border-red-100 px-6 py-5 text-sm text-red-600">
                    {t('errorLoadingIndicators')}
                  </div>
                ) : filteredAndSortedIndicators.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-24 text-gray-400 gap-4">
                    <div className="text-4xl text-gray-300">∅</div>
                    <p className="text-base">{t('noIndicatorsFound')}</p>
                  </div>
                ) : (
                  visibleIndicators.map((ind, index) => {
                    const isSelected = selectedId !== null && ind.id ? selectedId === ind.id : false;
                    return (
                      <IndicatorRow
                        key={ind.id}
                        indicator={ind}
                        onClick={() => handleRowClick(ind)}
                        isSelected={isSelected}
                        rowIndex={index}
                        isLoading={loadingIndicatorIds.has(ind.id)}
                        isSaved={isIndicatorSaved(ind.id)}
                        isAuthenticated={isAuthenticated}
                        onToggleSave={(e) => {
                          e.stopPropagation();
                          if (isIndicatorSaved(ind.id)) {
                            removeIndicator(ind.id);
                          } else {
                            saveIndicator(ind.id, ind.name);
                          }
                        }}
                      />
                    );
                  })
                )}
              </div>
            </div>
          </div>

          {/* Detail Panel — slides in from the right */}
          <DetailPanel
            indicator={selectedIndicator}
            onClose={handleClosePanel}
            loadingIndicatorIds={loadingIndicatorIds}
            apiBaseUrl={apiBaseUrl}
            isSaved={selectedIndicator ? isIndicatorSaved(selectedIndicator.id) : false}
            isAuthenticated={isAuthenticated}
            onToggleSave={selectedIndicator
              ? () => {
                  if (isIndicatorSaved(selectedIndicator.id)) {
                    removeIndicator(selectedIndicator.id);
                  } else {
                    saveIndicator(selectedIndicator.id, selectedIndicator.name);
                  }
                }
              : undefined}
          />
        </div>

        {/* ── Footer / Pagination ────────────────────────────────── */}
        {!loadingIndicators && !indicatorsError && filteredAndSortedIndicators.length > 0 && (
          <div className="print:hidden bg-white border-t border-gray-300">
            <div className="max-w-2xl mx-auto px-16 py-3 flex items-center gap-2">
              <button
                onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                disabled={currentPage <= 1}
                className="text-xs tracking-wide border border-gray-300 px-3 py-1.5 rounded hover:border-gray-900 disabled:text-gray-500 disabled:cursor-default disabled:hover:border-gray-300 transition-colors"
              >
                {t('pagination.previous')}
              </button>
              <div className="text-xs text-gray-500 flex-1 tracking-wide text-center">
                {t('pagination.page')} {currentPage} {t('pagination.of')} {totalPages} · {filteredAndSortedIndicators.length} {t('pagination.results')}
              </div>
              <button
                onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                disabled={currentPage >= totalPages}
                className="text-xs tracking-wide border border-gray-300 px-3 py-1.5 rounded hover:border-gray-900 disabled:text-gray-500 disabled:cursor-default disabled:hover:border-gray-300 transition-colors"
              >
                {t('pagination.next')}
              </button>
            </div>
          </div>
        )}

        <div className="print:hidden mt-auto"><Footer /></div>
      </div>

      {/* Floating Feedback Button — shown when user has searched */}
      {query.trim() && (
        <button
          onClick={() => setFeedbackModalOpen(true)}
          className="fixed bottom-32 right-8 z-[9997] flex items-center gap-2 px-6 py-3 bg-white text-primary-600 rounded-lg shadow-xl border-4 border-primary-600/20 hover:bg-primary-50 hover:shadow-2xl transition-all duration-300 font-bold uppercase text-sm"
          title={tSearch('giveFeedback')}
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
          </svg>
          <span className="hidden sm:inline">{tSearch('giveFeedback')}</span>
        </button>
      )}

      <FeedbackModal
        isOpen={feedbackModalOpen}
        onClose={() => setFeedbackModalOpen(false)}
        searchQuery={query.trim() || undefined}
      />
    </>
  );
}

export async function getServerSideProps(context: GetServerSidePropsContext) {
  return getI18nProps(context);
}
