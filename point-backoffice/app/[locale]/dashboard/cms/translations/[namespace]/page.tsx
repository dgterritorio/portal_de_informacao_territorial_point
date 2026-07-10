'use client';

import { useEffect, useMemo, useState } from 'react';
import useSWR from 'swr';
import { useTranslations } from 'next-intl';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { cmsAdminApi, TranslationOverrideDto, TranslationVersionDto } from '@/lib/api';
import { loadRuntimeConfig } from '@/lib/runtimeConfig';
import { flattenStringLeaves, unflattenStringLeaves } from '@/lib/flattenTranslations';
import { Toast } from '@/components/Toast';
import { useToast } from '@/hooks/useToast';

async function fetchBaseNamespace(locale: string, namespace: string): Promise<Record<string, string>> {
  const config = await loadRuntimeConfig();
  const response = await fetch(`${config.quickLinks.publicPortalUrl}/api/messages/${locale}`);
  if (!response.ok) {
    throw new Error(`Failed to load base catalog (${locale}): ${response.status}`);
  }
  const messages = await response.json();
  return flattenStringLeaves(messages?.[namespace]);
}

/** An empty override field means "use the base text" — drop it before saving. */
function withoutEmptyValues(flat: Record<string, string>): Record<string, string> {
  const result: Record<string, string> = {};
  for (const [key, value] of Object.entries(flat)) {
    if (value.trim() !== '') {
      result[key] = value;
    }
  }
  return result;
}

export default function TranslationNamespaceEditorPage() {
  const params = useParams();
  const locale = (params.locale as string) || 'pt';
  const namespace = params.namespace as string;
  const t = useTranslations('translationsEditor');
  const tc = useTranslations('common');
  const { toast, showToast, hideToast } = useToast();

  const { data: basePt, error: basePtError, isLoading: basePtLoading } =
    useSWR(['base-namespace', 'pt', namespace], () => fetchBaseNamespace('pt', namespace));
  const { data: baseEn, error: baseEnError, isLoading: baseEnLoading } =
    useSWR(['base-namespace', 'en', namespace], () => fetchBaseNamespace('en', namespace));
  const { data: override, error: overrideError, isLoading: overrideLoading, mutate: mutateOverride } =
    useSWR(['translation-override', namespace], () => cmsAdminApi.getTranslationOverride(namespace));

  const { data: versions, isLoading: versionsLoading, mutate: mutateVersions } =
    useSWR(['translation-versions', namespace], () => cmsAdminApi.listTranslationVersions(namespace));

  const [editsPt, setEditsPt] = useState<Record<string, string>>({});
  const [editsEn, setEditsEn] = useState<Record<string, string>>({});
  const [originalEditsPt, setOriginalEditsPt] = useState<Record<string, string>>({});
  const [originalEditsEn, setOriginalEditsEn] = useState<Record<string, string>>({});
  const [search, setSearch] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [restoringId, setRestoringId] = useState<number | null>(null);
  const [initialized, setInitialized] = useState(false);

  // Next.js keeps this component mounted across `namespace` param changes, so
  // editable state must be reset when navigating from one namespace to another.
  useEffect(() => {
    setInitialized(false);
    setEditsPt({});
    setEditsEn({});
    setOriginalEditsPt({});
    setOriginalEditsEn({});
  }, [namespace]);

  // Seed editable state from the loaded override exactly once per namespace visit.
  useEffect(() => {
    if (initialized || override === undefined) return;
    const pt = override ? flattenStringLeaves(override.content?.pt) : {};
    const en = override ? flattenStringLeaves(override.content?.en) : {};
    setEditsPt(pt);
    setEditsEn(en);
    setOriginalEditsPt(pt);
    setOriginalEditsEn(en);
    setInitialized(true);
  }, [override, initialized]);

  const allKeys = useMemo(() => {
    const keys = new Set<string>();
    Object.keys(basePt ?? {}).forEach((key) => keys.add(key));
    Object.keys(baseEn ?? {}).forEach((key) => keys.add(key));
    return Array.from(keys).sort();
  }, [basePt, baseEn]);

  const visibleKeys = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return allKeys;
    return allKeys.filter((key) => {
      if (key.toLowerCase().includes(term)) return true;
      return [basePt?.[key], baseEn?.[key], editsPt[key], editsEn[key]]
        .some((value) => value?.toLowerCase().includes(term));
    });
  }, [allKeys, search, basePt, baseEn, editsPt, editsEn]);

  const hasChanges =
    JSON.stringify(editsPt) !== JSON.stringify(originalEditsPt) ||
    JSON.stringify(editsEn) !== JSON.stringify(originalEditsEn);

  const isLoading = basePtLoading || baseEnLoading || overrideLoading;
  const loadError = basePtError || baseEnError || overrideError;

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const content = {
        pt: unflattenStringLeaves(withoutEmptyValues(editsPt)),
        en: unflattenStringLeaves(withoutEmptyValues(editsEn)),
      };
      const saved: TranslationOverrideDto = await cmsAdminApi.saveTranslationOverride(namespace, content);
      const pt = flattenStringLeaves(saved.content?.pt);
      const en = flattenStringLeaves(saved.content?.en);
      setEditsPt(pt);
      setEditsEn(en);
      setOriginalEditsPt(pt);
      setOriginalEditsEn(en);
      await mutateOverride(saved, { revalidate: false });
      showToast(t('saved'), 'success');
    } catch (err) {
      console.error('Failed to save translation override:', err);
      showToast(t('failedToSave'), 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleRestore = async (versionId: number) => {
    if (!window.confirm(t('restoreConfirm'))) return;
    setRestoringId(versionId);
    try {
      const restored: TranslationOverrideDto = await cmsAdminApi.restoreTranslationVersion(namespace, versionId);
      const pt = flattenStringLeaves(restored.content?.pt);
      const en = flattenStringLeaves(restored.content?.en);
      setEditsPt(pt);
      setEditsEn(en);
      setOriginalEditsPt(pt);
      setOriginalEditsEn(en);
      await mutateOverride(restored, { revalidate: false });
      await mutateVersions();
      showToast(t('restored'), 'success');
    } catch (err) {
      console.error('Failed to restore translation version:', err);
      showToast(t('failedToRestore'), 'error');
    } finally {
      setRestoringId(null);
    }
  };

  const handleReset = () => {
    setEditsPt(originalEditsPt);
    setEditsEn(originalEditsEn);
  };

  return (
    <div className="p-6 space-y-6">
      {toast.visible && <Toast toast={toast} onClose={hideToast} />}

      <div>
        <Link href={`/${locale}/dashboard/cms/translations`} className="text-sm text-indigo-600 hover:text-indigo-800">
          ← {t('backToList')}
        </Link>
        <h1 className="text-2xl font-bold text-gray-900 mt-1">{namespace}</h1>
        <p className="text-sm text-gray-500 mt-1">{t('subtitle')}</p>
      </div>

      <details className="bg-blue-50 border border-blue-200 rounded-md">
        <summary className="px-4 py-3 text-sm font-medium text-blue-800 cursor-pointer hover:bg-blue-100 rounded-md transition-colors select-none">
          <span className="inline-flex items-center gap-2">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            {t('helpGuide')}
          </span>
        </summary>
        <div className="px-4 pb-4 pt-2 space-y-3 text-sm text-blue-900">
          <div>
            <h4 className="font-semibold">{t('helpGuideHowOverrides')}</h4>
            <p className="mt-1 text-blue-800">{t('helpGuideHowOverridesDesc')}</p>
          </div>
          <div>
            <h4 className="font-semibold">{t('helpGuideHtml')}</h4>
            <p className="mt-1 text-blue-800">{t('helpGuideHtmlDesc')}</p>
            <p className="mt-1 font-mono text-xs text-blue-800">{t('helpGuideHtmlTags')}</p>
          </div>
          <div>
            <h4 className="font-semibold">{t('helpGuideSearch')}</h4>
            <p className="mt-1 text-blue-800">{t('helpGuideSearchDesc')}</p>
          </div>
          <div>
            <h4 className="font-semibold">{t('helpGuideVersions')}</h4>
            <p className="mt-1 text-blue-800">{t('helpGuideVersionsDesc')}</p>
          </div>
        </div>
      </details>

      {loadError && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md text-sm">
          {t('failedToLoad')}
        </div>
      )}

      {isLoading ? (
        <div className="text-sm text-gray-500">{tc('loading')}</div>
      ) : (
        <div className="space-y-3">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('searchPlaceholder')}
            className="w-full max-w-md px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />

          <div className="border border-gray-300 rounded-md overflow-hidden overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-1/6">{t('keyColumn')}</th>
                  <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-1/6">{t('baseTextPt')}</th>
                  <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-1/6">{t('overridePt')}</th>
                  <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-1/6">{t('baseTextEn')}</th>
                  <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-1/6">{t('overrideEn')}</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {visibleKeys.map((key) => {
                  const isOverridden = Boolean(editsPt[key]?.trim() || editsEn[key]?.trim());
                  return (
                    <tr key={key} className={isOverridden ? 'bg-amber-50' : undefined}>
                      <td className="px-3 py-2 text-xs font-mono text-gray-700 align-top">
                        {key}
                        {isOverridden && (
                          <span className="ml-2 inline-block px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-amber-800 bg-amber-200 rounded">
                            {t('overriddenBadge')}
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2 text-xs text-gray-500 align-top whitespace-pre-wrap">{basePt?.[key] ?? '—'}</td>
                      <td className="px-3 py-2 align-top">
                        <textarea
                          value={editsPt[key] ?? ''}
                          onChange={(e) => setEditsPt((prev) => ({ ...prev, [key]: e.target.value }))}
                          rows={2}
                          className="w-full px-2 py-1 text-xs border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 text-gray-700"
                        />
                      </td>
                      <td className="px-3 py-2 text-xs text-gray-500 align-top whitespace-pre-wrap">{baseEn?.[key] ?? '—'}</td>
                      <td className="px-3 py-2 align-top">
                        <textarea
                          value={editsEn[key] ?? ''}
                          onChange={(e) => setEditsEn((prev) => ({ ...prev, [key]: e.target.value }))}
                          rows={2}
                          className="w-full px-2 py-1 text-xs border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-indigo-500 text-gray-700"
                        />
                      </td>I nee
                    </tr>
                  );
                })}
                {visibleKeys.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-3 py-6 text-center text-sm text-gray-400">{t('noResults')}</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={handleSave}
              disabled={isSaving || !hasChanges}
              className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-md hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {isSaving ? tc('saving') : t('save')}
            </button>
            <button
              onClick={handleReset}
              disabled={!hasChanges}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {t('resetToDefault')}
            </button>
            {hasChanges && <span className="text-xs text-amber-600">{t('unsavedChanges')}</span>}
          </div>
        </div>
      )}

      <div className="space-y-3">
        <h2 className="text-lg font-semibold text-gray-900">{t('versionHistory')}</h2>
        {versionsLoading ? (
          <div className="text-sm text-gray-500">{tc('loading')}</div>
        ) : versions && versions.length > 0 ? (
          <ul className="divide-y divide-gray-200 border border-gray-200 rounded-md">
            {versions.map((version: TranslationVersionDto, index: number) => (
              <li key={version.id} className="flex items-center justify-between px-4 py-3 text-sm">
                <div>
                  <span className="font-medium text-gray-900">{t('version')} #{version.id}</span>
                  <span className="ml-2 text-gray-500">
                    {new Date(version.createdAt).toLocaleString(locale)} — {version.createdBy}
                  </span>
                  {version.restoredFromId != null && (
                    <span className="ml-2 text-xs text-gray-400">
                      ({t('restoredFrom')} #{version.restoredFromId})
                    </span>
                  )}
                </div>
                <button
                  onClick={() => handleRestore(version.id)}
                  disabled={index === 0 || restoringId !== null}
                  className="px-3 py-1 text-xs font-medium text-indigo-600 border border-indigo-200 rounded-md hover:bg-indigo-50 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                >
                  {restoringId === version.id ? tc('saving') : t('restore')}
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-gray-400">{t('noVersions')}</p>
        )}
      </div>
    </div>
  );
}
