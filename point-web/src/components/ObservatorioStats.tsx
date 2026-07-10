'use client';

import React from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { useCmsSlot, CmsContentItem } from '@/hooks/useCmsSlot';

interface StatItem {
  value: string;
  label: string;
  icon?: string;
  suffix?: string;
}

// Fallback stats used when the CMS slot is empty or unavailable
// Values and HTML labels mirror the live node/indicador_pagina_inicial nodes from dgterritorio.gov.pt
const FALLBACK_STATS: StatItem[] = [
  { value: '1 787 808', label: '<p>prédios em cadastro <a href="https://snic.dgterritorio.gov.pt/visualizadorCadastro" target="_blank" rel="noopener noreferrer">disponíveis on-line</a></p>' },
  { value: '379',       label: '<p>Indicadores do <a href="https://observatorioindicadores.dgterritorio.gov.pt/" target="_blank" rel="noopener noreferrer">Observatório do Ordenamento do Território e Urbanismo</a></p>' },
  { value: '2',         label: '<p>Publicações</p>' },
  { value: '2 981',     label: '<p>Planos territoriais publicados via <a href="http://ssaigt.dgterritorio.gov.pt/" target="_blank" rel="noopener noreferrer">submissão eletrónica</a></p>' },
];

/** Format a raw integer string with pt-PT convention: space as thousands separator.
 *  Uses a regex instead of toLocaleString() so the result is identical on the
 *  SSR Node.js process and in the browser (toLocaleString('pt-PT') is unreliable
 *  when Node.js is built without full ICU data, causing hydration mismatches). */
function formatValue(raw: string): string {
  const num = parseInt(String(raw).replace(/[^0-9]/g, ''), 10);
  if (isNaN(num)) return raw;
  return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0');
}

export const ObservatorioStats: React.FC = () => {
  const t = useTranslations('home');
  const router = useRouter();
  const { items, isLoading, error } = useCmsSlot({ slotId: 'dgt-indicadores', lang: router.locale || 'pt', size: 6 });

  // Map CMS items to StatItem shape, fall back to hardcoded stats
  const stats: StatItem[] = items.length > 0
    ? items.map((item: CmsContentItem) => ({
        value: formatValue((item.fields.value as string) || ''),
        label: (item.fields.label as string) || '',
        icon: (item.fields.icon as string) || undefined,
        suffix: (item.fields.suffix as string) || undefined,
      }))
    : FALLBACK_STATS;

  if (isLoading) {
    return (
      <div className="bg-gray-100 py-12 border-t border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[...Array(4)].map((_, index) => (
              <div key={index} className="bg-primary-600 rounded-lg p-6">
                <div className="animate-pulse">
                  <div className="bg-primary-400 h-10 w-32 rounded mb-2"></div>
                  <div className="bg-primary-500 h-4 w-full rounded"></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gray-100 py-12 border-t border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
            {t('errorLoadingIndicators')}: {error}
          </div>
        )}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {stats.map((stat, index) => (
            <div
              key={index}
              className="bg-primary-600 rounded-lg p-6 shadow-card hover:bg-primary-700 hover:shadow-card-hover transition-all duration-300"
            >
              <div className="font-heading text-3xl font-bold text-white mb-2">
                {stat.value}{stat.suffix ? ` ${stat.suffix}` : ''}
              </div>
              <div className="text-sm text-primary-100 [&_a]:underline [&_a]:underline-offset-2 [&_a:hover]:text-white"
                   dangerouslySetInnerHTML={{ __html: stat.label }} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
