'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import useSWR from 'swr';
import { crawlerApi, CrawlerRun, CrawlerStatus, DEFAULT_SITES } from '@/lib/api';

/** Format seconds into a human-readable duration string, e.g. "1h 23m 45s" */
function formatDuration(startedAt: string | null, endedAt: string | null): string {
  if (!startedAt) return '—';
  const end = endedAt ? new Date(endedAt) : new Date();
  const secs = Math.max(0, Math.floor((end.getTime() - new Date(startedAt).getTime()) / 1000));
  if (secs < 60) return `${secs}s`;
  const m = Math.floor(secs / 60) % 60;
  const h = Math.floor(secs / 3600);
  if (h > 0) return `${h}h ${m}m`;
  return `${m}m ${secs % 60}s`;
}

const RUN_STATUS_COLORS: Record<string, string> = {
  running:   'bg-blue-100 text-blue-800',
  completed: 'bg-green-100 text-green-800',
  failed:    'bg-red-100 text-red-800',
  stopped:   'bg-gray-100 text-gray-700',
};

const PHASE_COLORS: Record<string, string> = {
  idle: 'bg-gray-100 text-gray-800',
  crawling: 'bg-blue-100 text-blue-800',
  embedding: 'bg-purple-100 text-purple-800',
  completed: 'bg-green-100 text-green-800',
  failed: 'bg-red-100 text-red-800',
  stopping: 'bg-yellow-100 text-yellow-800',
};

export default function CrawlerPage() {
  const t = useTranslations('crawler');

  // ── crawl configuration state ────────────────────────────────────────────
  const [followExternal, setFollowExternal] = useState(false);
  const [externalMaxDepth, setExternalMaxDepth] = useState(1);

  // ── run history state ────────────────────────────────────────────────────
  const [expandedRunId, setExpandedRunId] = useState<number | null>(null);
  const { data: runs } = useSWR<CrawlerRun[]>(
    'crawler-runs',
    () => crawlerApi.getRuns(15),
    { refreshInterval: 10_000 },
  );

  // ── action state ─────────────────────────────────────────────────────────
  const [actionLoading, setActionLoading] = useState<'start' | 'reindex' | 'stop' | null>(null);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const { data: status, error, mutate } = useSWR<CrawlerStatus>(
    'crawler-status',
    () => crawlerApi.getStatus(),
    { refreshInterval: 3000 },
  );

  const isRunning =
    status?.phase === 'crawling' || status?.phase === 'embedding' || status?.phase === 'stopping';

  // ── action handlers ──────────────────────────────────────────────────────
  const handleStart = async () => {
    if (!confirm(t('confirmStart', { count: DEFAULT_SITES.length }))) return;
    setActionLoading('start');
    setMessage(null);
    try {
      await crawlerApi.start({
        sites: DEFAULT_SITES,
        follow_external: followExternal,
        external_max_depth: followExternal ? externalMaxDepth : undefined,
      });
      setMessage({ type: 'success', text: t('jobStarted') });
      mutate();
    } catch {
      setMessage({ type: 'error', text: t('serviceUnavailable') });
    } finally {
      setActionLoading(null);
    }
  };

  const handleReindex = async () => {
    if (!confirm(t('confirmReindex'))) return;
    setActionLoading('reindex');
    setMessage(null);
    try {
      await crawlerApi.reindex();
      setMessage({ type: 'success', text: t('jobReindexed') });
      mutate();
    } catch {
      setMessage({ type: 'error', text: t('serviceUnavailable') });
    } finally {
      setActionLoading(null);
    }
  };

  const handleStop = async () => {
    if (!confirm(t('confirmStop'))) return;
    setActionLoading('stop');
    setMessage(null);
    try {
      await crawlerApi.stop();
      setMessage({ type: 'success', text: t('jobStopped') });
      mutate();
    } catch {
      setMessage({ type: 'error', text: t('serviceUnavailable') });
    } finally {
      setActionLoading(null);
    }
  };

  const phaseKey = (status?.phase || 'idle') as string;
  const phaseLabel = t(`phases.${phaseKey}` as Parameters<typeof t>[0]);
  const phaseColor = PHASE_COLORS[phaseKey] || PHASE_COLORS.idle;

  const showSiteProgress =
    isRunning && status?.total_sites && status.total_sites > 0 && status?.current_site;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">{t('title')}</h1>
        <p className="text-gray-600 mt-1">{t('description')}</p>
      </div>

      {/* Alert message */}
      {message && (
        <div
          className={`rounded-lg p-4 ${
            message.type === 'success' ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'
          }`}
        >
          {message.text}
        </div>
      )}

      {/* Service unavailable */}
      {error && (
        <div className="rounded-lg p-4 bg-red-50 text-red-800">{t('serviceUnavailable')}</div>
      )}

      {/* ── Status card ───────────────────────────────────────────────────── */}
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-semibold text-gray-900">{t('status')}</h2>
          <span
            className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${phaseColor}`}
          >
            {isRunning && <span className="w-2 h-2 rounded-full bg-current mr-2 animate-pulse" />}
            {phaseLabel}
            {/*{showSiteProgress && (*/}
            {/*  <span className="ml-2 opacity-75">*/}
            {/*    ({t('siteProgress', {*/}
            {/*      current: (status!.current_site_index ?? 0) + 1,*/}
            {/*      total: status!.total_sites ?? 0,*/}
            {/*    })})*/}
            {/*  </span>*/}
            {/*)}*/}
          </span>
        </div>

        <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {showSiteProgress && (
            <div className="bg-blue-50 rounded-lg p-4 sm:col-span-3">
              <dt className="text-sm font-medium text-blue-600">{t('currentSite')}</dt>
              <dd className="mt-1 text-sm font-semibold text-blue-900">{status!.current_site}</dd>
            </div>
          )}
          <div className="bg-gray-50 rounded-lg p-4">
            <dt className="text-sm font-medium text-gray-500">{t('startedAt')}</dt>
            <dd className="mt-1 text-sm text-gray-900">
              {status?.started_at ? new Date(status.started_at).toLocaleString() : '—'}
            </dd>
          </div>
          <div className="bg-gray-50 rounded-lg p-4">
            <dt className="text-sm font-medium text-gray-500">{t('endedAt')}</dt>
            <dd className="mt-1 text-sm text-gray-900">
              {status?.ended_at ? new Date(status.ended_at).toLocaleString() : '—'}
            </dd>
          </div>
          <div className="bg-gray-50 rounded-lg p-4">
            <dt className="text-sm font-medium text-gray-500">{t('pagesTotal')}</dt>
            <dd className="mt-1 text-lg font-semibold text-gray-900">
              {status?.pages_total ?? 0}
            </dd>
          </div>
          <div className="bg-gray-50 rounded-lg p-4">
            <dt className="text-sm font-medium text-gray-500">{t('pagesEmbedded')}</dt>
            <dd className="mt-1 text-lg font-semibold text-gray-900">
              {status?.pages_embedded_total ?? 0}
            </dd>
          </div>
          <div className="bg-gray-50 rounded-lg p-4">
            <dt className="text-sm font-medium text-gray-500">{t('chunksTotal')}</dt>
            <dd className="mt-1 text-lg font-semibold text-gray-900">
              {status?.chunks_total ?? 0}
            </dd>
          </div>
          {status?.error && (
            <div className="bg-red-50 rounded-lg p-4 sm:col-span-2">
              <dt className="text-sm font-medium text-red-600">{t('error')}</dt>
              <dd className="mt-1 text-sm text-red-800 font-mono">{status.error}</dd>
            </div>
          )}
        </dl>
      </div>

      {/* ── Configuration card ────────────────────────────────────────────── */}
      <div className="bg-white rounded-lg shadow p-6 space-y-6">
        {/* Sites section */}
        <div>
          <h2 className="text-lg font-semibold text-gray-900 mb-3">{t('sitesTitle')}</h2>
          <div className={`flex items-start gap-3 p-3 rounded-lg border w-fit ${
            isRunning && status?.current_site === DEFAULT_SITES[0].name
              ? 'border-blue-400 bg-blue-50'
              : 'border-indigo-300 bg-indigo-50'
          }`}>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-gray-800 flex items-center gap-1">
                {DEFAULT_SITES[0].name}
                {isRunning && status?.current_site === DEFAULT_SITES[0].name && (
                  <span className="inline-flex items-center gap-1 text-blue-600 text-xs font-normal">
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse" />
                    crawling
                  </span>
                )}
              </p>
              <p className="text-xs text-gray-500 truncate" title={DEFAULT_SITES[0].url}>
                {DEFAULT_SITES[0].url}
              </p>
            </div>
          </div>
        </div>

        {/* Crawl options section */}
        <div className="border-t pt-5">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">{t('crawlOptions')}</h2>
          <div className="flex flex-col sm:flex-row gap-6">
            {/* Follow external toggle */}
            <label className="flex items-center gap-3 cursor-pointer select-none">
              <button
                role="switch"
                aria-checked={followExternal}
                onClick={() => !isRunning && setFollowExternal((v) => !v)}
                disabled={isRunning}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-1 disabled:opacity-50 disabled:cursor-not-allowed ${
                  followExternal ? 'bg-indigo-600' : 'bg-gray-300'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                    followExternal ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
              <span className="text-sm font-medium text-gray-700">{t('followExternal')}</span>
            </label>

            {/* Max depth — only shown when follow external is enabled */}
            {followExternal && (
              <div className="flex items-center gap-3">
                <label
                  htmlFor="ext-depth"
                  className="text-sm font-medium text-gray-700 whitespace-nowrap"
                >
                  {t('externalMaxDepth')}
                </label>
                <input
                  id="ext-depth"
                  type="number"
                  min={1}
                  max={5}
                  value={externalMaxDepth}
                  onChange={(e) => setExternalMaxDepth(Math.max(1, Number(e.target.value)))}
                  disabled={isRunning}
                  className="w-20 rounded-md border text-gray-600 border-gray-300 px-2 py-1 text-sm focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed"
                />
                <p className="text-xs text-gray-500 hidden sm:block">{t('externalMaxDepthHelp')}</p>
              </div>
            )}
          </div>
          {followExternal && (
            <p className="mt-2 text-xs text-gray-500 sm:hidden">{t('externalMaxDepthHelp')}</p>
          )}
        </div>
      </div>

      {/* ── Run history card ──────────────────────────────────────────────── */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">{t('runs.title')}</h2>

        {!runs || runs.length === 0 ? (
          <p className="text-sm text-gray-500">{t('runs.noRuns')}</p>
        ) : (
          <div className="space-y-2">
            {runs.map((run) => {
              const isExpanded = expandedRunId === run.id;
              const statusColor = RUN_STATUS_COLORS[run.status] || RUN_STATUS_COLORS.stopped;
              return (
                <div key={run.id} className="border border-gray-200 rounded-lg overflow-hidden">
                  {/* ── Run header row ── */}
                  <button
                    className="w-full text-left px-4 py-3 hover:bg-gray-50 transition-colors"
                    onClick={() => setExpandedRunId(isExpanded ? null : run.id)}
                  >
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${statusColor}`}>
                        {run.status === 'running' && <span className="w-1.5 h-1.5 rounded-full bg-current mr-1.5 animate-pulse" />}
                        {t(`runs.statuses.${run.status}` as Parameters<typeof t>[0])}
                      </span>
                      <span className="text-xs font-medium text-gray-700">
                        {t(`runs.runType.${run.run_type}` as Parameters<typeof t>[0])}
                      </span>
                      <span className="text-xs text-gray-500">
                        {run.started_at ? new Date(run.started_at).toLocaleString() : '—'}
                      </span>
                      <span className="text-xs text-gray-400">{formatDuration(run.started_at, run.ended_at)}</span>
                      {/*<span className="ml-auto flex items-center gap-4 text-xs text-gray-600">*/}
                      {/*  <span>{t('runs.pagesCrawled')}: <strong>{run.pages_crawled}</strong></span>*/}
                      {/*  <span>{t('runs.pagesEmbedded')}: <strong>{run.pages_embedded}</strong></span>*/}
                      {/*  <span>{t('runs.chunksCreated')}: <strong>{run.chunks_created}</strong></span>*/}
                      {/*  <span className="text-gray-400">{isExpanded ? '▲' : '▼'}</span>*/}
                      {/*</span>*/}
                    </div>
                    {run.error_message && (
                      <p className="mt-1 text-xs text-red-600 font-mono truncate">{run.error_message}</p>
                    )}
                  </button>

                  {/* ── Per-site breakdown ── */}
                  {isExpanded && (
                    <div className="border-t border-gray-200 overflow-x-auto">
                      {run.sites.length === 0 ? (
                        <p className="px-4 py-3 text-xs text-gray-500">{t('runs.naSites')}</p>
                      ) : (
                        <table className="min-w-full text-xs">
                          <thead className="bg-gray-50">
                            <tr>
                              <th className="px-4 py-2 text-left font-medium text-gray-500">{t('runs.siteName')}</th>
                              <th className="px-4 py-2 text-left font-medium text-gray-500">{t('runs.siteStatus')}</th>
                              <th className="px-4 py-2 text-right font-medium text-gray-500">{t('runs.sitePagesLabel')}</th>
                              <th className="px-4 py-2 text-right font-medium text-gray-500">{t('runs.duration')}</th>
                              <th className="px-4 py-2 text-left font-medium text-gray-500">{t('runs.siteError')}</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-100">
                            {run.sites.map((site) => {
                              const siteColor = RUN_STATUS_COLORS[site.status] || RUN_STATUS_COLORS.stopped;
                              return (
                                <tr key={site.id} className="hover:bg-gray-50">
                                  <td className="px-4 py-2 font-medium text-gray-800">{site.site_name}</td>
                                  <td className="px-4 py-2">
                                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${siteColor}`}>
                                      {t(`runs.statuses.${site.status}` as Parameters<typeof t>[0])}
                                    </span>
                                  </td>
                                  <td className="px-4 py-2 text-right text-gray-700">{site.pages_crawled}</td>
                                  <td className="px-4 py-2 text-right text-gray-500">{formatDuration(site.started_at, site.ended_at)}</td>
                                  <td className="px-4 py-2 text-red-600 font-mono truncate max-w-xs">{site.error_message ?? '—'}</td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ── Actions card ──────────────────────────────────────────────────── */}
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex flex-wrap gap-4">
          <button
            onClick={handleStart}
            disabled={isRunning || actionLoading !== null}
            className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {actionLoading === 'start' ? t('starting') : t('startJob')}
          </button>
          <button
            onClick={handleReindex}
            disabled={isRunning || actionLoading !== null}
            className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-amber-600 hover:bg-amber-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {actionLoading === 'reindex' ? t('reindexing') : t('reindexJob')}
          </button>
          <button
            onClick={handleStop}
            disabled={!isRunning || status?.phase === 'stopping' || actionLoading !== null}
            className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-red-600 hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {actionLoading === 'stop' ? t('stopping') : t('stopJob')}
          </button>
        </div>
      </div>
    </div>
  );
}

