'use client';

import { useEffect, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import useSWR from 'swr';
import { rndgApi, RndgPollState, mapaAdminApi } from '@/lib/api';

function StatCard({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="bg-gray-50 rounded-lg p-4">
      <dt className="text-sm font-medium text-gray-500">{label}</dt>
      <dd className="mt-1 text-lg font-semibold text-gray-900">{value}</dd>
    </div>
  );
}

function formatDateTime(iso: string | null | undefined, fallback: string): string {
  if (!iso) return fallback;
  return new Date(iso).toLocaleString();
}

function formatDate(iso: string | null | undefined, fallback: string): string {
  if (!iso) return fallback;
  return new Date(iso).toLocaleDateString();
}

export default function RndgPollerPage() {
  const t = useTranslations('rndg');
  const tMapa = useTranslations('mapa');

  const [actionLoading, setActionLoading] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [mapaLoading, setMapaLoading] = useState(false);
  const [mapaMessage, setMapaMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  // Remember the lastPollAt value before we fired the trigger so we can detect when it advances
  const preTriggerPollAt = useRef<string | null>(null);

  const { data: pollState, error, mutate } = useSWR<RndgPollState | null>(
    'rndg-poll-state',
    () => rndgApi.getPollState(),
    // Poll every 5 s while a job is running, otherwise every 30 s
    { refreshInterval: isProcessing ? 5_000 : 30_000 },
  );

  // Detect when the poll state advances past the pre-trigger timestamp → job finished
  useEffect(() => {
    if (!isProcessing || !pollState?.lastPollAt || !preTriggerPollAt.current) return;
    if (pollState.lastPollAt !== preTriggerPollAt.current) {
      setIsProcessing(false);
      setActionLoading(false);
      setMessage({ type: 'success', text: t('pollSuccess', { count: pollState.entriesFetched }) });
    }
  }, [isProcessing, pollState, t]);

  const handleTriggerPoll = async () => {
    setActionLoading(true);
    setMessage(null);
    // Capture current state timestamp so we can detect when it advances
    preTriggerPollAt.current = pollState?.lastPollAt ?? null;
    try {
      const result = await rndgApi.triggerPoll();
      if (result.status === 'processing') {
        // Server accepted the request — poll is running in the background
        setIsProcessing(true);
        // actionLoading stays true; the useEffect above will clear it when done
        return;
      }
      // Synchronous result (shouldn't happen with current backend, kept as safety net)
      setMessage({ type: 'success', text: t('pollSuccess', { count: result.entriesFetched ?? 0 }) });
      mutate();
    } catch {
      setMessage({ type: 'error', text: t('pollError') });
    } finally {
      if (!isProcessing) setActionLoading(false);
    }
  };

  const handleTriggerMapaRefresh = async () => {
    setMapaLoading(true);
    setMapaMessage(null);
    try {
      await mapaAdminApi.triggerRefresh();
      setMapaMessage({ type: 'success', text: tMapa('refreshTriggered') });
    } catch {
      setMapaMessage({ type: 'error', text: tMapa('refreshError') });
    } finally {
      setMapaLoading(false);
    }
  };

  const never = t('never');

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">{t('title')}</h1>
        <p className="text-gray-600 mt-1">{t('description')}</p>
      </div>

      {/* Processing banner — shown while background poll is running */}
      {isProcessing && (
        <div className="rounded-lg p-4 bg-blue-50 text-blue-800 flex items-center gap-3">
          <span className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600 flex-shrink-0" />
          <span>{t('pollProcessing') || 'A sincronizar o catálogo RNDG em segundo plano. Este processo pode demorar alguns minutos…'}</span>
        </div>
      )}

      {/* Alert / feedback */}
      {!isProcessing && message && (
        <div className={`rounded-lg p-4 ${message.type === 'success' ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'}`}>
          {message.text}
        </div>
      )}

      {error && (
        <div className="rounded-lg p-4 bg-red-50 text-red-800">{t('serviceUnavailable')}</div>
      )}

      {/* Status card */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">{t('pollState')}</h2>

        {pollState === null && !error ? (
          <p className="text-sm text-gray-500">{t('noPollState')}</p>
        ) : pollState ? (
          <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <StatCard
              label={t('lastPollAt')}
              value={formatDateTime(pollState.lastPollAt, never)}
            />
            <StatCard
              label={t('lastChangeDate')}
              value={formatDate(pollState.lastChangeDate, never)}
            />
            <StatCard
              label={t('entriesFetched')}
              value={pollState.entriesFetched}
            />
          </dl>
        ) : (
          /* still loading */
          <div className="flex items-center gap-3 text-sm text-gray-400">
            <span className="animate-spin rounded-full h-4 w-4 border-b-2 border-indigo-600" />
            {t('refreshing')}
          </div>
        )}
      </div>

      {/* Actions card */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">{t('actions')}</h2>
        <button
          onClick={handleTriggerPoll}
          disabled={actionLoading || isProcessing}
          className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isProcessing
            ? <><span className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />{t('pollProcessingShort') || 'A sincronizar…'}</>
            : actionLoading
              ? <><span className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />{t('triggering')}</>
              : t('triggerPoll')}
        </button>
      </div>

      {/* MAPA search pool refresh — separate cache from the RNDG catalog above,
          but sourced from the same SNIG/GeoNetwork API, so it lives on this page too. */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-1">{tMapa('actionsTitle')}</h2>
        <p className="text-sm text-gray-600 mb-4">{tMapa('actionsDescription')}</p>

        {mapaMessage && (
          <div className={`rounded-lg p-4 mb-4 ${mapaMessage.type === 'success' ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'}`}>
            {mapaMessage.text}
          </div>
        )}

        <button
          onClick={handleTriggerMapaRefresh}
          disabled={mapaLoading}
          className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {mapaLoading
            ? <><span className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2" />{tMapa('triggering')}</>
            : tMapa('triggerRefresh')}
        </button>
      </div>
    </div>
  );
}

