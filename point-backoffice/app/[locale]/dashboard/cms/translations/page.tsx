'use client';

import { useMemo } from 'react';
import useSWR from 'swr';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { cmsAdminApi, TranslationOverrideSummaryDto } from '@/lib/api';
import { loadRuntimeConfig } from '@/lib/runtimeConfig';

async function fetchBaseNamespaces(): Promise<string[]> {
  const config = await loadRuntimeConfig();
  const response = await fetch(`${config.quickLinks.publicPortalUrl}/api/messages/pt`);
  if (!response.ok) {
    throw new Error(`Failed to load base catalog: ${response.status}`);
  }
  const messages = await response.json();
  return Object.keys(messages).sort();
}

function formatDate(value: string, locale: string): string {
  return new Date(value).toLocaleString(locale, {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export default function TranslationsAdminPage() {
  const params = useParams();
  const locale = (params.locale as string) || 'pt';
  const t = useTranslations('translationsEditor');
  const tc = useTranslations('common');

  const { data: namespaces, error: namespacesError, isLoading: namespacesLoading } =
    useSWR('point-web-namespaces', fetchBaseNamespaces);

  const { data: overrides, error: overridesError, isLoading: overridesLoading } =
    useSWR('translation-overrides', cmsAdminApi.listTranslationOverrides);

  const overridesByNamespace = useMemo(() => {
    const map = new Map<string, TranslationOverrideSummaryDto>();
    (overrides ?? []).forEach((summary) => map.set(summary.namespace, summary));
    return map;
  }, [overrides]);

  const isLoading = namespacesLoading || overridesLoading;
  const error = namespacesError || overridesError;

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">{t('title')}</h1>
        <p className="text-sm text-gray-500 mt-1">{t('subtitle')}</p>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md text-sm">
          {t('failedToLoad')}
        </div>
      )}

      {isLoading ? (
        <div className="text-sm text-gray-500">{tc('loading')}</div>
      ) : (
        <div className="border border-gray-300 rounded-md overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  {t('namespace')}
                </th>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  {t('overridesColumn')}
                </th>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  {t('lastUpdated')}
                </th>
                <th className="px-4 py-2" />
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {(namespaces ?? []).map((namespace) => {
                const summary = overridesByNamespace.get(namespace);
                return (
                  <tr key={namespace} className="hover:bg-gray-50">
                    <td className="px-4 py-3 text-sm font-medium text-gray-900">{namespace}</td>
                    <td className="px-4 py-3 text-sm text-gray-700">
                      {summary
                        ? t('keysOverridden', { count: summary.keyCount })
                        : <span className="text-gray-400">{t('noOverrides')}</span>}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-500">
                      {summary
                        ? `${formatDate(summary.updatedAt, locale)} — ${t('updatedBy', { user: summary.updatedBy })}`
                        : '—'}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Link
                        href={`/${locale}/dashboard/cms/translations/${namespace}`}
                        className="text-sm font-medium text-indigo-600 hover:text-indigo-800"
                      >
                        {t('openEditor')}
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
