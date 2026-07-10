'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { loadRuntimeConfig } from '@/lib/runtimeConfig';

export default function GrafanaPage() {
  const t = useTranslations('nav');
  const [grafanaUrl, setGrafanaUrl] = useState<string>('');
  const [isLoading, setIsLoading] = useState(true);
  const [iframeError, setIframeError] = useState(false);

  useEffect(() => {
    loadRuntimeConfig().then((config) => {
      setGrafanaUrl(config.monitoring.grafanaUrl ?? 'https://localhost/grafana/');
      setIsLoading(false);
    });
  }, []);

  return (
    <div className="flex flex-col" style={{ height: 'calc(100vh - 8rem)' }}>
      <div className="flex items-center justify-between mb-4">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">{t('grafana')}</h1>
          <p className="text-sm text-gray-500 mt-1">{grafanaUrl}</p>
        </div>
        {grafanaUrl && (
          <a
            href={grafanaUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 text-sm text-indigo-600 hover:text-indigo-800"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
            </svg>
            Abrir em separador
          </a>
        )}
      </div>

      {isLoading && (
        <div className="flex-1 flex items-center justify-center bg-white rounded-lg shadow">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600" />
        </div>
      )}

      {!isLoading && iframeError && (
        <div className="flex-1 flex flex-col items-center justify-center bg-white rounded-lg shadow text-center p-8">
          <svg className="w-16 h-16 text-gray-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
              d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
          </svg>
          <p className="text-gray-700 font-medium">Não foi possível carregar o Grafana</p>
          <p className="text-gray-500 text-sm mt-1">
            Verifique se o serviço está em execução em{' '}
            <a href={grafanaUrl} target="_blank" rel="noopener noreferrer"
              className="text-indigo-600 underline">{grafanaUrl}</a>
          </p>
        </div>
      )}

      {!isLoading && !iframeError && grafanaUrl && (
        <iframe
          src={grafanaUrl}
          className="flex-1 w-full border-0 rounded-lg shadow bg-white"
          title="Grafana"
          onError={() => setIframeError(true)}
        />
      )}
    </div>
  );
}

