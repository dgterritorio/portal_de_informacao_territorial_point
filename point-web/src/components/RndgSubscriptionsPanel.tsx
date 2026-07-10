import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslations } from 'next-intl';
import { useKeycloakAccount } from '@/hooks/useKeycloakAccount';
import { getRuntimeConfig } from '@/lib/runtimeConfig';
import type { RndgAlert, RndgEntryPreview, RndgFacetItem } from '@/types/perfil';
import { ConfirmDialog } from './ConfirmDialog';

interface Props {
  user: { username: string; email?: string } | null;
  isAuthenticated: boolean;
}

async function apiToken() {
  const { getToken } = await import('@/lib/keycloak');
  return getToken();
}
async function apiBase() {
  const { loadRuntimeConfig } = await import('@/lib/runtimeConfig');
  const cfg = await loadRuntimeConfig();
  return cfg.apiBaseUrl as string;
}

type SortKey = 'changeDate,desc' | 'changeDate,asc' | 'title,asc' | 'title,desc';

export function RndgSubscriptionsPanel({ user, isAuthenticated }: Props) {
  const t = useTranslations('auth');

  // ── Core data ────────────────────────────────────────────────────────────────
  const [rndgAlerts, setRndgAlerts]           = useState<RndgAlert[]>([]);
  const [loadingRndg, setLoadingRndg]         = useState(true);
  const [rndgTopicCats, setRndgTopicCats]     = useState<RndgFacetItem[]>([]);

  // ── Form ─────────────────────────────────────────────────────────────────────
  const [showRndgForm, setShowRndgForm]         = useState(false);
  const [rndgFormTopicCat, setRndgFormTopicCat] = useState('');
  const [rndgFormChannels, setRndgFormChannels] = useState<string[]>(['IN_APP']);
  const [rndgFormFrequency]                     = useState('IMMEDIATE');
  const [rndgSubmitting, setRndgSubmitting]     = useState(false);

  // ── Entry search (server-side) ────────────────────────────────────────────────
  const [entrySearch, setEntrySearch]           = useState('');
  const [entrySearchDebounced, setEntrySearchDebounced] = useState('');

  // ── User contact info (resolved from Keycloak profile) ───────────────────────
  // phoneNumber is fetched from GET /api/user/profile (Admin API — always reliable).
  const { phoneNumber: userPhone, loading: phoneLoading } = useKeycloakAccount();

  // ── Feature flags ─────────────────────────────────────────────────────────────
  const enableEmailSmsNotifications = getRuntimeConfig().features.enableEmailSmsNotifications;

  // ── Entry preview ─────────────────────────────────────────────────────────────
  const [rndgPreviewEntries, setRndgPreviewEntries] = useState<RndgEntryPreview[]>([]);
  const [rndgPreviewTotal, setRndgPreviewTotal]     = useState(0);
  const [rndgPreviewPage, setRndgPreviewPage]       = useState(0);
  const [rndgPreviewSort, setRndgPreviewSort]       = useState<SortKey>('changeDate,desc');
  const [rndgPreviewLoading, setRndgPreviewLoading] = useState(false);
  const [rndgPreviewExpanded, setRndgPreviewExpanded] = useState<Set<string>>(new Set());

  // Debounce entry search
  useEffect(() => {
    const timer = setTimeout(() => {
      setEntrySearchDebounced(entrySearch);
      setRndgPreviewPage(0); // Reset to first page when search changes
    }, 300);
    return () => clearTimeout(timer);
  }, [entrySearch]);

  // ── Per-entry subscription ────────────────────────────────────────────────────
  const [rndgEntryFormOpen, setRndgEntryFormOpen]     = useState<string | null>(null);
  const [rndgEntrySubmitting, setRndgEntrySubmitting] = useState(false);

  // ── Delete confirmation ─────────────────────────────────────────────────────────
  const [pendingDeleteId, setPendingDeleteId] = useState<number | null>(null);

  // ── Fetch alerts ─────────────────────────────────────────────────────────────
  const fetchRndgAlerts = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const [token, base] = await Promise.all([apiToken(), apiBase()]);
      if (!token) return;
      const res = await fetch(`${base}/api/v1/alerts?size=100`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        const content = data.content || data || [];
        setRndgAlerts(content.filter((a: RndgAlert) => a.alertType === 'RNDG_CATALOG_UPDATE'));
      }
    } catch (e) { console.error('Failed to fetch RNDG alerts:', e); }
  }, [isAuthenticated]);

  // Initial load: facets + alerts
  useEffect(() => {
    (async () => {
      try {
        const base = await apiBase();
        const facetsRes = await fetch(`${base}/api/v1/rndg/facets`);
        if (facetsRes.ok) {
          const data = await facetsRes.json();
          const recentSet = new Set<string>(data.recentlyUpdatedCategories || []);
          setRndgTopicCats((data.topicCats || []).map((tc: Omit<RndgFacetItem, 'recentlyUpdated'>) => ({
            ...tc, recentlyUpdated: recentSet.has(tc.name),
          })));
        }
        await fetchRndgAlerts();
      } catch (e) { console.error('Failed to load RNDG data:', e); }
      finally { setLoadingRndg(false); }
    })();
  }, [isAuthenticated, fetchRndgAlerts]);

  // Poll every 15 s
  useEffect(() => {
    if (!isAuthenticated) return;
    const id = setInterval(fetchRndgAlerts, 15_000);
    return () => clearInterval(id);
  }, [isAuthenticated, fetchRndgAlerts]);



  // Preview entries when category or search changes
  useEffect(() => {
    if (!rndgFormTopicCat) { setRndgPreviewEntries([]); setRndgPreviewTotal(0); return; }
    (async () => {
      setRndgPreviewLoading(true);
      try {
        const base = await apiBase();
        const params = new URLSearchParams({ size: '10', page: String(rndgPreviewPage), sort: rndgPreviewSort });
        params.set('topicCat', rndgFormTopicCat);
        if (entrySearchDebounced.trim()) {
          params.set('query', entrySearchDebounced.trim());
        }
        const res = await fetch(`${base}/api/v1/rndg/entries?${params}`);
        if (res.ok) {
          const data = await res.json();
          setRndgPreviewEntries(data.content || []);
          setRndgPreviewTotal(data.totalElements || 0);
        }
      } catch { setRndgPreviewEntries([]); }
      finally { setRndgPreviewLoading(false); }
    })();
  }, [rndgFormTopicCat, rndgPreviewPage, rndgPreviewSort, entrySearchDebounced]);

  // ── Handlers ─────────────────────────────────────────────────────────────────
  const toggleChannel = (ch: string) =>
    setRndgFormChannels(prev => prev.includes(ch) ? prev.filter(c => c !== ch) : [...prev, ch]);

  const submitCategorySubscription = async () => {
    if (rndgFormChannels.length === 0) return;
    setRndgSubmitting(true);
    try {
      const [token, base] = await Promise.all([apiToken(), apiBase()]);
      if (!token) return;
      const topicLabel = rndgTopicCats.find(tc => tc.name === rndgFormTopicCat)?.label || rndgFormTopicCat;
      const label = topicLabel || 'Todas as categorias';
      const body = {
        alertType: 'RNDG_CATALOG_UPDATE', name: `RNDG: ${label}`,
        description: `Subscrição RNDG — ${label}`, topicCat: rndgFormTopicCat || null,
        notificationChannels: rndgFormChannels,
        notificationFrequency: rndgFormFrequency,
      };
      const res = await fetch(`${base}/api/v1/alerts`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (res.ok) {
        const created = await res.json(); setRndgAlerts(prev => [...prev, created]);
        setShowRndgForm(false); setRndgFormTopicCat(''); setRndgFormChannels(['IN_APP']); setEntrySearch('');
        setRndgPreviewEntries([]); setRndgPreviewTotal(0); setRndgPreviewExpanded(new Set());
      }
    } catch (e) { console.error('Failed to create RNDG subscription:', e); }
    finally { setRndgSubmitting(false); }
  };

  const submitEntrySubscription = async (entry: RndgEntryPreview) => {
    if (rndgFormChannels.length === 0) return;
    setRndgEntrySubmitting(true);
    try {
      const [token, base] = await Promise.all([apiToken(), apiBase()]);
      if (!token) return;
      const entryTitle = entry.title || entry.orgName || entry.uuid;
      const body = {
        alertType: 'RNDG_CATALOG_UPDATE', name: `RNDG: ${entryTitle}`.slice(0, 200),
        description: `Subscrição RNDG — registo ${entry.uuid}`, rndgEntryUuid: entry.uuid,
        notificationChannels: rndgFormChannels,
        notificationFrequency: rndgFormFrequency,
      };
      const res = await fetch(`${base}/api/v1/alerts`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (res.ok) { const created = await res.json(); setRndgAlerts(prev => [...prev, created]); setRndgEntryFormOpen(null); }
    } catch (e) { console.error('Failed to create per-entry RNDG subscription:', e); }
    finally { setRndgEntrySubmitting(false); }
  };

  const toggleAlert = async (alertId: number, isActive: boolean) => {
    try {
      const [token, base] = await Promise.all([apiToken(), apiBase()]);
      if (!token) return;
      const res = await fetch(`${base}/api/v1/alerts/${alertId}`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive }),
      });
      if (res.ok) setRndgAlerts(prev => prev.map(a => a.id === alertId ? { ...a, isActive } : a));
    } catch (e) { console.error('Failed to toggle alert:', e); }
  };

  const deleteAlert = async (alertId: number) => {
    try {
      const [token, base] = await Promise.all([apiToken(), apiBase()]);
      if (!token) return;
      const res = await fetch(`${base}/api/v1/alerts/${alertId}`, {
        method: 'DELETE', headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) setRndgAlerts(prev => prev.filter(a => a.id !== alertId));
    } catch (e) { console.error('Failed to delete alert:', e); }
  };

  const handleDeleteClick = (alertId: number) => {
    setPendingDeleteId(alertId);
  };

  const handleConfirmDelete = () => {
    if (pendingDeleteId !== null) {
      deleteAlert(pendingDeleteId);
      setPendingDeleteId(null);
    }
  };

  const handleCancelDelete = () => {
    setPendingDeleteId(null);
  };

  // ── Derived ──────────────────────────────────────────────────────────────────
  const channelLabel = (ch: string) =>
    ch === 'IN_APP' ? `🖥️ ${t('rndgChannelInApp') || 'Na plataforma'}`
    : ch === 'EMAIL' ? `📧 ${t('rndgChannelEmail') || 'Email'}`
    : ch === 'SMS'   ? `💬 ${t('rndgChannelSms')   || 'SMS'}` : ch;

  return (
    <div className="bg-white rounded-lg border border-gray-200 divide-y divide-gray-100 mt-6">
      {/* Header */}
      <div className="px-5 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h2 className="font-sans text-xs font-semibold uppercase tracking-wider text-gray-600">
            {t('rndgSubscriptions') || 'Subscrições RNDG'}
          </h2>
          <p className="text-xs text-gray-600 font-normal normal-case tracking-normal">
            {t('rndgSubscriptionsDescription') || 'Receba notificações quando registos do catálogo RNDG forem criados ou atualizados.'}
          </p>
          {rndgAlerts.length > 0 && (
            <span className="px-1.5 py-0.5 bg-primary-100 text-primary-700 text-xs font-bold rounded-full leading-none">
              {rndgAlerts.length}
            </span>
          )}
        </div>
        <button onClick={() => setShowRndgForm(!showRndgForm)} className="text-xs font-semibold text-accent-blue hover:underline">
          {showRndgForm ? (t('cancel') || 'Cancelar') : (t('addSubscription') || '＋ Adicionar subscrição')}
        </button>
      </div>

      {/* Add subscription form */}
      {showRndgForm && (
        <RndgSubscriptionForm
          topicCats={rndgTopicCats}
          rndgFormTopicCat={rndgFormTopicCat}
          setRndgFormTopicCat={(v) => { setRndgFormTopicCat(v); setRndgPreviewPage(0); setEntrySearch(''); setEntrySearchDebounced(''); }}
          rndgFormChannels={rndgFormChannels}
          toggleChannel={toggleChannel}
          userPhone={userPhone}
          phoneLoading={phoneLoading}
          userEmail={user?.email ?? null}
          rndgSubmitting={rndgSubmitting}
          onSubmit={submitCategorySubscription}
          previewEntries={rndgPreviewEntries}
          previewTotal={rndgPreviewTotal}
          previewPage={rndgPreviewPage}
          setPreviewPage={setRndgPreviewPage}
          previewSort={rndgPreviewSort}
          setPreviewSort={setRndgPreviewSort}
          previewLoading={rndgPreviewLoading}
          previewExpanded={rndgPreviewExpanded}
          setPreviewExpanded={setRndgPreviewExpanded}
          rndgAlerts={rndgAlerts}
          rndgEntryFormOpen={rndgEntryFormOpen}
          setRndgEntryFormOpen={setRndgEntryFormOpen}
          rndgEntrySubmitting={rndgEntrySubmitting}
          onSubmitEntry={submitEntrySubscription}
          channelLabel={channelLabel}
          t={t}
          entrySearch={entrySearch}
          setEntrySearch={setEntrySearch}
          enableEmailSmsNotifications={enableEmailSmsNotifications}
        />
      )}

      {/* Subscription list */}
      {loadingRndg ? (
        <div className="flex items-center justify-center py-10">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-accent-blue" />
        </div>
      ) : rndgAlerts.length === 0 && !showRndgForm ? (
        <div className="flex flex-col items-center justify-center py-10 text-gray-400">
          <svg className="w-8 h-8 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
          </svg>
          <p className="text-sm text-gray-600">{t('rndgNoSubscriptions') || 'Não tem subscrições ativas'}</p>
          <p className="text-xs mt-0.5 text-gray-600">{t('rndgSubscribeHint') || 'Subscreva categorias do RNDG para receber alertas'}</p>
        </div>
      ) : (
        <div className="divide-y divide-gray-100">
          {rndgAlerts.map(alert => {
            const isPerRecord = !!alert.rndgEntryUuid;
            const matchedCat = rndgTopicCats.find(tc => tc.name === alert.topicCat);
            const rowLabel = isPerRecord
              ? alert.name.replace(/^RNDG:\s*/, '')
              : matchedCat?.label || alert.topicCat || 'Todas as categorias';
            const categoryRecentlyUpdated = !isPerRecord && matchedCat?.recentlyUpdated;
            return (
              <div key={alert.id} className="flex items-center gap-4 px-5 py-3 hover:bg-gray-50 transition-colors">
                <span className="text-lg flex-shrink-0">{isPerRecord ? '📌' : '🔔'}</span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">{rowLabel}</p>
                    {categoryRecentlyUpdated && (
                      <span className="flex-shrink-0 text-xs bg-green-50 text-green-700 border border-green-200 px-1.5 py-0.5 rounded font-medium">{t('rndgRecentlyUpdated')}</span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 mt-0.5">
                    {alert.notificationChannels.map(ch => (
                      <span key={ch} className="text-xs bg-gray-100 text-gray-600 px-1.5 py-0.5 rounded">{channelLabel(ch)}</span>
                    ))}
                    <span className="text-xs text-gray-600">· {alert.notificationFrequency === 'IMMEDIATE' ? (t('rndgFrequencyImmediate') || 'Imediata') : alert.notificationFrequency === 'DAILY' ? (t('rndgFrequencyDaily') || 'Diária') : (t('rndgFrequencyWeekly') || 'Semanal')}</span>
                    <span className={`text-xs font-semibold ${alert.isActive ? 'text-green-700' : 'text-gray-600'}`}>{alert.isActive ? `✅ ${t('rndgStatusActive') || 'Ativa'}` : `⏸ ${t('rndgStatusInactive') || 'Inativa'}`}</span>
                  </div>
                </div>
                <div className="flex gap-3 flex-shrink-0">
                  <button
                    onClick={() => toggleAlert(alert.id, !alert.isActive)}
                    title={alert.isActive ? (t('rndgDeactivate') || 'Desativar') : (t('rndgActivate') || 'Ativar')}
                    aria-label={alert.isActive ? (t('rndgDeactivate') || 'Desativar') : (t('rndgActivate') || 'Ativar')}
                    className={`p-1 rounded transition-colors ${alert.isActive ? 'text-gray-400 hover:text-amber-500' : 'text-gray-400 hover:text-green-600'}`}>
                    {alert.isActive ? (<svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></svg>) : (<svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="5 3 19 12 5 21 5 3"/></svg>)}
                  </button>
                  <button
                    onClick={() => handleDeleteClick(alert.id)}
                    title={t('deleteBookmark') || 'Eliminar'}
                    aria-label={t('deleteBookmark') || 'Eliminar'}
                    className="p-1 rounded text-gray-400 hover:text-red-500 transition-colors">
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={pendingDeleteId !== null}
        title={t('deleteBookmark') || 'Eliminar'}
        message={t('confirmDeleteSubscription') || 'Tem a certeza que deseja eliminar esta subscrição?'}
        confirmLabel={t('deleteBookmark') || 'Eliminar'}
        cancelLabel={t('cancel') || 'Cancelar'}
        onConfirm={handleConfirmDelete}
        onCancel={handleCancelDelete}
        destructive
      />
    </div>
  );
}


// ── Sub-component: Add-subscription form ─────────────────────────────────────

interface FormProps {
  topicCats: RndgFacetItem[];
  rndgFormTopicCat: string;
  setRndgFormTopicCat: (v: string) => void;
  rndgFormChannels: string[];
  toggleChannel: (ch: string) => void;
  /** Phone number from Keycloak profile — null means not configured, undefined means still loading */
  userPhone: string | null;
  phoneLoading: boolean;
  userEmail: string | null;
  rndgSubmitting: boolean;
  onSubmit: () => void;
  previewEntries: RndgEntryPreview[];
  previewTotal: number;
  previewPage: number;
  setPreviewPage: (fn: (p: number) => number) => void;
  previewSort: 'changeDate,desc' | 'changeDate,asc' | 'title,asc' | 'title,desc';
  setPreviewSort: (s: 'changeDate,desc' | 'changeDate,asc' | 'title,asc' | 'title,desc') => void;
  previewLoading: boolean;
  previewExpanded: Set<string>;
  setPreviewExpanded: (fn: (s: Set<string>) => Set<string>) => void;
  rndgAlerts: RndgAlert[];
  rndgEntryFormOpen: string | null;
  setRndgEntryFormOpen: (uuid: string | null) => void;
  rndgEntrySubmitting: boolean;
  onSubmitEntry: (entry: RndgEntryPreview) => void;
  channelLabel: (ch: string) => string;
  t: (key: string, opts?: any) => string;
  entrySearch: string;
  setEntrySearch: (v: string) => void;
  enableEmailSmsNotifications: boolean;
}

function RndgSubscriptionForm({
  topicCats, rndgFormTopicCat, setRndgFormTopicCat,
  rndgFormChannels, toggleChannel,
  userPhone, phoneLoading, userEmail,
  rndgSubmitting, onSubmit,
  previewEntries, previewTotal, previewPage, setPreviewPage,
  previewSort, setPreviewSort, previewLoading,
  previewExpanded, setPreviewExpanded,
  rndgAlerts, rndgEntryFormOpen, setRndgEntryFormOpen,
  rndgEntrySubmitting, onSubmitEntry,
  channelLabel, t,
  entrySearch, setEntrySearch,
  enableEmailSmsNotifications,
}: FormProps) {
  return (
    <div className="px-5 py-4 space-y-3 bg-gray-50">
      {/* Category selector */}
      <div>
        <label className="text-xs text-gray-700 mb-1 block">{t('rndgTopicCategory') || 'Categoria ISO'}</label>
        <select value={rndgFormTopicCat} onChange={e => setRndgFormTopicCat(e.target.value)}
          className="w-full px-3 py-2 text-sm border border-gray-200 rounded-md focus:outline-none focus:ring-1 focus:ring-primary-400">
          <option value="">{t('rndgAllCategories') || 'Todas as categorias'}</option>
          {topicCats.map(tc => (
            <option key={tc.name} value={tc.name}>
              {tc.recentlyUpdated ? '⬤ ' : ''}{tc.label || tc.name} ({tc.count})
            </option>
          ))}
        </select>
        {topicCats.some(tc => tc.recentlyUpdated) && (
          <p className="mt-1 text-xs text-gray-600"><span className="text-primary-500 font-bold">⬤</span> {t('rndgUpdatedLast7Days') || 'Actualizado nos últimos 7 dias'}</p>
        )}
      </div>

      {/* Entry preview table */}
      {rndgFormTopicCat && (
        <RndgEntryPreviewTable
          entries={previewEntries} total={previewTotal} page={previewPage}
          setPage={setPreviewPage} sort={previewSort} setSort={setPreviewSort}
          loading={previewLoading} expanded={previewExpanded} setExpanded={setPreviewExpanded}
          rndgAlerts={rndgAlerts} entryFormOpen={rndgEntryFormOpen}
          setEntryFormOpen={setRndgEntryFormOpen} entrySubmitting={rndgEntrySubmitting}
          onSubmitEntry={onSubmitEntry} rndgFormChannels={rndgFormChannels}
          toggleChannel={toggleChannel} userPhone={userPhone} userEmail={userEmail} t={t}
          entrySearch={entrySearch} setEntrySearch={setEntrySearch}
          enableEmailSmsNotifications={enableEmailSmsNotifications}
        />
      )}

      {/* Channels */}
      <div>
        <label className="text-xs text-gray-700 mb-1 block">{t('rndgNotificationChannels') || 'Canais de notificação'}</label>
        <div className="flex flex-wrap gap-3">
          {(['IN_APP', 'EMAIL', 'SMS'] as const).map(ch => {
            const emailDisabled = ch === 'EMAIL' && !enableEmailSmsNotifications;
            const smsDisabled = ch === 'SMS' && (!enableEmailSmsNotifications || (!phoneLoading && !userPhone));
            const channelDisabled = emailDisabled || smsDisabled;
            const disabledTitle = emailDisabled
              ? (t('rndgChannelEmailDisabled') || 'Notificações por email temporariamente indisponíveis')
              : smsDisabled && !enableEmailSmsNotifications
                ? (t('rndgChannelSmsDisabled') || 'Notificações por SMS temporariamente indisponíveis')
                : smsDisabled
                  ? (t('rndgSmsDisabledHint') || 'Adicione um número de telefone no seu perfil para ativar notificações por SMS')
                  : undefined;
            return (
              <label key={ch}
                className={`flex items-center gap-1.5 text-sm ${channelDisabled ? 'opacity-50 cursor-not-allowed' : ''}`}
                title={disabledTitle}>
                <input type="checkbox" checked={rndgFormChannels.includes(ch)}
                  onChange={() => !channelDisabled && toggleChannel(ch)}
                  disabled={channelDisabled}
                  className="rounded border-gray-300 disabled:cursor-not-allowed" />
                {channelLabel(ch)}
                {smsDisabled && !enableEmailSmsNotifications && <span className="text-xs text-gray-600 ml-0.5">({t('rndgChannelSmsDisabled') || 'indisponível'})</span>}
                {smsDisabled && enableEmailSmsNotifications && <span className="text-xs text-gray-600 ml-0.5">({t('rndgSmsNoPhone') || 'sem nº de telefone'})</span>}
                {emailDisabled && <span className="text-xs text-gray-600 ml-0.5">({t('rndgChannelEmailDisabled') || 'indisponível'})</span>}
              </label>
            );
          })}
        </div>
      </div>
      {/* Contact info on file for selected channels */}
      {(rndgFormChannels.includes('EMAIL') || rndgFormChannels.includes('SMS')) && (
        <div className="rounded-md bg-blue-50 border border-blue-100 px-3 py-2 space-y-1">
          <p className="text-xs font-medium text-blue-700">{t('rndgContactOnFile') || 'Notificações serão enviadas para:'}</p>
          {rndgFormChannels.includes('EMAIL') && (
            <p className="text-xs text-blue-800 flex items-center gap-1.5">
              <span>📧</span>
              {userEmail
                ? <span className="font-mono">{userEmail}</span>
                : <span className="italic text-blue-400">{t('rndgNoEmail') || 'Sem email associado'}</span>}
            </p>
          )}
          {rndgFormChannels.includes('SMS') && userPhone && (
            <p className="text-xs text-blue-800 flex items-center gap-1.5">
              <span>💬</span>
              <span className="font-mono">+351 {userPhone}</span>
            </p>
          )}
        </div>
      )}

      <button onClick={onSubmit} disabled={rndgSubmitting || rndgFormChannels.length === 0}
        className="px-4 py-2 bg-primary-600 text-white text-sm font-semibold rounded-md hover:bg-primary-700 disabled:opacity-50 transition-colors">
        {rndgSubmitting ? (t('rndgSubscribing') || 'A subscrever...') : (t('rndgSubscribe') || 'Subscrever')}
      </button>
    </div>
  );
}


// ── Sub-component: Entry preview table ───────────────────────────────────────

interface PreviewTableProps {
  entries: RndgEntryPreview[];
  total: number;
  page: number;
  setPage: (fn: (p: number) => number) => void;
  sort: 'changeDate,desc' | 'changeDate,asc' | 'title,asc' | 'title,desc';
  setSort: (s: 'changeDate,desc' | 'changeDate,asc' | 'title,asc' | 'title,desc') => void;
  loading: boolean;
  expanded: Set<string>;
  setExpanded: (fn: (s: Set<string>) => Set<string>) => void;
  rndgAlerts: RndgAlert[];
  entryFormOpen: string | null;
  setEntryFormOpen: (uuid: string | null) => void;
  entrySubmitting: boolean;
  onSubmitEntry: (entry: RndgEntryPreview) => void;
  rndgFormChannels: string[];
  toggleChannel: (ch: string) => void;
  userPhone: string | null;
  userEmail: string | null;
  t: (key: string, opts?: any) => string;
  entrySearch: string;
  setEntrySearch: (v: string) => void;
  enableEmailSmsNotifications: boolean;
}

function RndgEntryPreviewTable({
  entries, total, page, setPage, sort, setSort, loading,
  expanded, setExpanded, rndgAlerts, entryFormOpen, setEntryFormOpen,
  entrySubmitting, onSubmitEntry, rndgFormChannels, toggleChannel,
  userPhone, userEmail, t,
  entrySearch, setEntrySearch,
  enableEmailSmsNotifications,
}: PreviewTableProps) {
  const channelLabel = (ch: string) =>
    ch === 'IN_APP' ? `🖥️ ${t('rndgChannelInApp') || 'Na plataforma'}` : ch === 'EMAIL' ? `📧 ${t('rndgChannelEmail') || 'Email'}` : ch === 'SMS' ? `💬 ${t('rndgChannelSms') || 'SMS'}` : ch;

  return (
    <div className="rounded-md border border-gray-200 bg-white overflow-hidden">
      {/* Table header: search + count + sort + pagination */}
      <div className="px-3 py-2 bg-gray-50 border-b border-gray-100 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <input
            type="text"
            value={entrySearch}
            onChange={e => setEntrySearch(e.target.value)}
            placeholder={t('rndgSearchEntriesPlaceholder') || 'Pesquisar registos...'}
            className="flex-1 min-w-0 px-2 py-1 text-xs border border-gray-200 rounded focus:outline-none focus:ring-1 focus:ring-primary-400"
          />
          <span className="text-xs font-semibold text-gray-700 shrink-0">
            {loading ? (t('rndgPreviewLoading') || 'A carregar...') : `${t('rndgPreviewCount', { count: total }) || 'registos correspondentes'}`}
          </span>
        </div>
        <div className="flex items-center gap-1 ml-auto">
          {(['changeDate', 'title'] as const).map(field => {
            const [activeField, activeDir] = sort.split(',');
            const isActive = activeField === field;
            const isDesc = activeDir === 'desc';
            const label = field === 'changeDate' ? (t('rndgSortDate') || 'Data') : (t('rndgSortName') || 'Nome');
            type SortKey = 'changeDate,desc' | 'changeDate,asc' | 'title,asc' | 'title,desc';
            return (
              <button key={field}
                onClick={() => {
                  const [f, d] = sort.split(',');
                  const next: SortKey = f === field
                    ? `${field},${d === 'desc' ? 'asc' : 'desc'}` as SortKey
                    : `${field},${field === 'changeDate' ? 'desc' : 'asc'}` as SortKey;
                  setSort(next);
                }}
                className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-xs transition-colors ${isActive ? 'text-primary-700 font-semibold' : 'text-gray-400 hover:text-gray-600'}`}>
                {label}
                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  {isActive && !isDesc ? <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 15l7-7 7 7" />
                    : isActive && isDesc ? <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7" />
                    : <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16V4m0 0L3 8m4-4l4 4M17 8v12m0 0l4-4m-4 4l-4-4" />}
                </svg>
              </button>
            );
          })}
          {!loading && total > 10 && (
            <>
              <span className="w-px h-3 bg-gray-200 mx-0.5" />
              <span className="text-xs text-gray-600">{page * 10 + 1}–{Math.min((page + 1) * 10, total)} / {total}</span>
              <button onClick={() => setPage(p => Math.max(0, p - 1))} disabled={page === 0}
                className="p-0.5 text-gray-400 hover:text-gray-700 disabled:opacity-30 disabled:cursor-not-allowed" aria-label={t('rndgPrevPage') || 'Página anterior'}>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
              </button>
              <button onClick={() => setPage(p => (p + 1) * 10 < total ? p + 1 : p)} disabled={(page + 1) * 10 >= total}
                className="p-0.5 text-gray-400 hover:text-gray-700 disabled:opacity-30 disabled:cursor-not-allowed" aria-label={t('rndgNextPage') || 'Próxima página'}>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Rows */}
      {loading ? (
        <div className="flex justify-center py-5"><div className="animate-spin rounded-full h-5 w-5 border-b-2 border-primary-600" /></div>
      ) : entries.length === 0 ? (
        <p className="text-xs text-gray-600 text-center py-5">{t('rndgPreviewEmpty') || 'Nenhum registo encontrado.'}</p>
      ) : (
        <ul className="divide-y divide-gray-100">
          {entries.map(entry => {
            const isExpanded = expanded.has(entry.uuid);
            const isEntryFormOpen = entryFormOpen === entry.uuid;
            const isSubscribed = rndgAlerts.some(a => a.rndgEntryUuid === entry.uuid && a.isActive);
            const displayTitle = entry.title || entry.orgName || entry.uuid;
            const snigUrl = `https://snig.dgterritorio.gov.pt/rndg/srv/por/catalog.search#/metadata/${entry.uuid}`;
            const recentlyUpdated = entry.changeDate
              ? new Date(entry.changeDate) >= new Date(Date.now() - 7 * 864e5)
              : false;
            return (
              <li key={entry.uuid} className="px-3 py-2.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <p className="text-sm font-medium text-gray-800 line-clamp-2">{displayTitle}</p>
                      {recentlyUpdated && (
                        <span className="flex-shrink-0 text-xs bg-green-50 text-green-700 border border-green-200 px-1.5 py-0.5 rounded font-medium">{t('rndgRecentlyUpdated')}</span>
                      )}
                    </div>
                    {(entry.referenceDate || entry.changeDate) && (
                      <div className="flex flex-wrap gap-x-3 mt-0.5">
                        {entry.referenceDate && <span className="text-xs text-gray-600"><span className="font-medium">Ref:</span> {entry.referenceDate}</span>}
                        {entry.changeDate && <span className="text-xs text-gray-600"><span className="font-medium">Alt:</span> {entry.changeDate}</span>}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0 mt-0.5">
                    <button onClick={() => setEntryFormOpen(isEntryFormOpen ? null : entry.uuid)}
                      className={`transition-colors ${isSubscribed ? 'text-primary-600' : isEntryFormOpen ? 'text-primary-500' : 'text-gray-300 hover:text-gray-500'}`}
                      title={isSubscribed ? (t('rndgSubscribed') || 'Subscrito') : (t('rndgSubscribeRecord') || 'Subscrever este registo')}>
                      {isSubscribed
                        ? <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor"><path d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" /></svg>
                        : <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" /></svg>}
                    </button>
                    <a href={snigUrl} target="_blank" rel="noopener noreferrer" className="text-xs font-medium text-accent-blue hover:underline">
                      {t('rndgPreviewOpen') || 'SNIG ↗'}
                    </a>
                    {entry.defaultAbstract && (
                      <button onClick={() => setExpanded(prev => { const n = new Set(prev); n.has(entry.uuid) ? n.delete(entry.uuid) : n.add(entry.uuid); return n; })}
                        className="text-gray-400 hover:text-gray-600 transition-colors" aria-label={isExpanded ? (t('rndgCollapse') || 'Recolher') : (t('rndgExpand') || 'Expandir')}>
                        <svg className={`w-4 h-4 transition-transform ${isExpanded ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                      </button>
                    )}
                  </div>
                </div>
                {isExpanded && entry.defaultAbstract && (
                  <p className="mt-1.5 text-xs text-gray-700 line-clamp-4">{entry.defaultAbstract}</p>
                )}
                {isEntryFormOpen && !isSubscribed && (
                  <div className="mt-2 pt-2 border-t border-gray-100 space-y-2">
                    <p className="text-xs text-gray-700 font-medium">{t('rndgSubscribeRecordChanges') || 'Subscrever alterações deste registo'}</p>
                    <div className="flex flex-wrap gap-3">
                      {(['IN_APP', 'EMAIL', 'SMS'] as const).map(ch => {
                        const emailDisabled = ch === 'EMAIL' && !enableEmailSmsNotifications;
                        const smsDisabled = ch === 'SMS' && (!enableEmailSmsNotifications || !userPhone);
                        const channelDisabled = emailDisabled || smsDisabled;
                        const disabledTitle = emailDisabled
                          ? (t('rndgChannelEmailDisabled') || 'Notificações por email temporariamente indisponíveis')
                          : smsDisabled && !enableEmailSmsNotifications
                            ? (t('rndgChannelSmsDisabled') || 'Notificações por SMS temporariamente indisponíveis')
                            : smsDisabled
                              ? (t('rndgSmsDisabledHint') || 'Adicione um número de telefone no seu perfil para ativar notificações por SMS')
                              : undefined;
                        return (
                          <label key={ch}
                            className={`flex items-center gap-1 text-xs ${channelDisabled ? 'opacity-50 cursor-not-allowed' : ''}`}
                            title={disabledTitle}>
                            <input type="checkbox" checked={rndgFormChannels.includes(ch)}
                              onChange={() => !channelDisabled && toggleChannel(ch)}
                              disabled={channelDisabled}
                              className="rounded border-gray-300 disabled:cursor-not-allowed" />
                            {channelLabel(ch)}
                            {smsDisabled && !enableEmailSmsNotifications && <span className="ml-0.5 text-gray-600">{t('rndgChannelSmsDisabled') || '(indisponível)'}</span>}
                            {smsDisabled && enableEmailSmsNotifications && <span className="ml-0.5 text-gray-600">{t('rndgNoPhone') || '(sem nº)'}</span>}
                            {emailDisabled && <span className="ml-0.5 text-gray-600">{t('rndgChannelEmailDisabled') || '(indisponível)'}</span>}
                          </label>
                        );
                      })}
                    </div>
                    {(rndgFormChannels.includes('EMAIL') || rndgFormChannels.includes('SMS')) && (
                      <div className="rounded bg-blue-50 border border-blue-100 px-2.5 py-1.5 space-y-0.5">
                        <p className="text-xs font-medium text-blue-700">{t('rndgContactOnFile') || 'Notificações serão enviadas para:'}</p>
                        {rndgFormChannels.includes('EMAIL') && (
                          <p className="text-xs text-blue-800 flex items-center gap-1">
                            <span>📧</span>
                            {userEmail
                              ? <span className="font-mono">{userEmail}</span>
                              : <span className="italic text-blue-400">{t('rndgNoEmail') || 'Sem email associado'}</span>}
                          </p>
                        )}
                        {rndgFormChannels.includes('SMS') && userPhone && (
                          <p className="text-xs text-blue-800 flex items-center gap-1">
                            <span>💬</span>
                            <span className="font-mono">+351 {userPhone}</span>
                          </p>
                        )}
                      </div>
                    )}
                    <div className="flex items-center gap-2">
                      <button onClick={() => onSubmitEntry(entry)} disabled={entrySubmitting || rndgFormChannels.length === 0}
                        className="px-3 py-1 bg-primary-600 text-white text-xs font-semibold rounded hover:bg-primary-700 disabled:opacity-50 transition-colors">
                        {entrySubmitting ? (t('rndgSubscribing') || 'A subscrever...') : (t('rndgSubscribe') || 'Subscrever')}
                      </button>
                      <button onClick={() => setEntryFormOpen(null)} className="text-xs text-gray-400 hover:text-gray-600">{t('cancel') || 'Cancelar'}</button>
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}