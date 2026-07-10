import React, { useState, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { Indicator } from '@/types/observatorio';
import { loadRuntimeConfig } from '@/lib/runtimeConfig';

interface IndicatorDetailPanelProps {
  indicator: Indicator;
  onBack?: () => void;
}

interface OotuIndicatorInfo {
  id: number;
  name: string;
  symbol: string;
  type: string;
  precision: number;
  defaultGeo: string | null;
  defaultYear: string | null;
  exploreUrl: string;
  description: string | null;
}

/** Render markdown-flavoured analysis text: bold + bullet lists. */
function Description({ text }: { text: string }) {
  const lines = text.split(/\r?\n/);
  const elements: React.ReactNode[] = [];
  let listItems: React.ReactNode[] = [];

  const flushList = () => {
    if (listItems.length) {
      elements.push(
        <ul key={`ul-${elements.length}`} className="list-disc list-outside ml-5 space-y-2">
          {listItems}
        </ul>
      );
      listItems = [];
    }
  };

  const renderInline = (s: string) =>
    s.split(/\*\*(.+?)\*\*/g).map((p, i) =>
      i % 2 === 1
        ? <strong key={i} className="font-semibold text-gray-800">{p}</strong>
        : p
    );

  lines.forEach((line, idx) => {
    const trimmed = line.replace(/^\*\s+/, '').trim();
    if (line.match(/^\*\s+/)) {
      listItems.push(
        <li key={idx} className="text-gray-600 leading-relaxed">{renderInline(trimmed)}</li>
      );
    } else if (trimmed) {
      flushList();
      elements.push(
        <p key={idx} className="text-gray-600 leading-relaxed">{renderInline(trimmed)}</p>
      );
    }
  });
  flushList();

  return <div className="space-y-3 text-sm">{elements}</div>;
}

export const IndicatorDetailPanel: React.FC<IndicatorDetailPanelProps> = ({ indicator, onBack }) => {
  const t = useTranslations('observatorioPage');

  const [apiBaseUrl, setApiBaseUrl] = useState('');
  const [info, setInfo] = useState<OotuIndicatorInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    loadRuntimeConfig().then((cfg) => setApiBaseUrl(cfg.apiBaseUrl));
  }, []);

  useEffect(() => {
    if (!apiBaseUrl) return;
    let cancelled = false;
    setLoading(true);
    setError(false);
    setInfo(null);

    fetch(`${apiBaseUrl}/api/observatorio/indicators/${indicator.id}/info`)
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((data: OotuIndicatorInfo) => { if (!cancelled) setInfo(data); })
      .catch(() => { if (!cancelled) setError(true); })
      .finally(() => { if (!cancelled) setLoading(false); });

    return () => { cancelled = true; };
  }, [apiBaseUrl, indicator.id]);

  return (
    <div className="overflow-y-auto">
      <div className="max-w-3xl mx-auto px-8 py-8">

        {/* ── Back + print ────────────────────────────────────── */}
        <div className="flex items-center justify-between mb-6 print:hidden">
          {onBack ? (
            <button
              onClick={onBack}
              className="flex items-center gap-1.5 text-sm text-primary-600 hover:text-primary-800 font-medium transition-colors"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              {t('backToIndicators')}
            </button>
          ) : <span />}
          <button
            onClick={() => window.print()}
            title={t('printPanel')}
            className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
            </svg>
          </button>
        </div>

        {/* ── Indicator heading ────────────────────────────────── */}
        <div className="mb-7">
          <h2 className="text-2xl font-bold text-gray-900 leading-snug mb-1">{indicator.name}</h2>
          <span className="text-xs text-gray-400 font-mono">#{indicator.publicId}</span>
        </div>

        {/* ── Body ─────────────────────────────────────────────── */}
        {loading ? (
          <div className="flex items-center justify-center py-24">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600" />
          </div>
        ) : error ? (
          <div className="rounded-lg bg-red-50 border border-red-100 px-4 py-3 text-sm text-red-600">
            {t('errorLoadingData')}
          </div>
        ) : info ? (
          <div className="space-y-8">

            {/* OOTU CTA */}
            <a
              href={info.exploreUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2.5 bg-primary-600 text-white text-sm font-semibold rounded-lg hover:bg-primary-700 transition-colors shadow-sm"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
              </svg>
              {t('exploreOnOotu')}
            </a>

            {/* Metadata grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {info.symbol && (
                <div className="bg-gray-50 rounded-lg px-4 py-3 border border-gray-100">
                  <p className="text-xs text-gray-400 uppercase tracking-wide mb-1">{t('symbol')}</p>
                  <p className="text-sm font-semibold text-gray-800">{info.symbol}</p>
                </div>
              )}
              {info.precision != null && (
                <div className="bg-gray-50 rounded-lg px-4 py-3 border border-gray-100">
                  <p className="text-xs text-gray-400 uppercase tracking-wide mb-1">{t('precisionLabel')}</p>
                  <p className="text-sm font-semibold text-gray-800">{info.precision}</p>
                </div>
              )}
              {info.defaultYear && (
                <div className="bg-gray-50 rounded-lg px-4 py-3 border border-gray-100">
                  <p className="text-xs text-gray-400 uppercase tracking-wide mb-1">{t('timePeriod')}</p>
                  <p className="text-sm font-semibold text-gray-800">{info.defaultYear}</p>
                </div>
              )}
              {info.defaultGeo && (
                <div className="bg-gray-50 rounded-lg px-4 py-3 border border-gray-100">
                  <p className="text-xs text-gray-400 uppercase tracking-wide mb-1">{t('geographyLevel')}</p>
                  <p className="text-sm font-semibold text-gray-800 font-mono">{info.defaultGeo}</p>
                </div>
              )}
              {info.type && (
                <div className="bg-gray-50 rounded-lg px-4 py-3 border border-gray-100">
                  <p className="text-xs text-gray-400 uppercase tracking-wide mb-1">{t('chartType')}</p>
                  <p className="text-sm font-semibold text-gray-800">{info.type}</p>
                </div>
              )}
            </div>

            {/* Description / AI analysis */}
            {info.description && (
              <>
                <div className="border-t border-gray-100" />
                <div>
                  <h3 className="font-sans text-xs font-semibold text-gray-500 uppercase tracking-wide mb-4">
                    {t('description')}
                  </h3>
                  <Description text={info.description} />
                </div>
              </>
            )}

          </div>
        ) : null}
      </div>
    </div>
  );
};
