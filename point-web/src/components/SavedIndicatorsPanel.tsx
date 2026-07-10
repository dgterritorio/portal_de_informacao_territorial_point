import React, { useState } from 'react';
import Link from 'next/link';
import type { SavedIndicator } from '@/types/perfil';
import { ConfirmDialog } from './ConfirmDialog';

interface Props {
  indicators: SavedIndicator[];
  onRemove: (indicatorId: number) => void;
  t: (key: string) => string;
}

function ChartIcon() {
  return (
    <svg className="w-4 h-4 text-primary-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
    </svg>
  );
}

export function SavedIndicatorsPanel({ indicators, onRemove, t }: Props) {
  const [pendingRemoveId, setPendingRemoveId] = useState<number | null>(null);

  const handleRemoveClick = (indicatorId: number) => {
    setPendingRemoveId(indicatorId);
  };

  const handleConfirmRemove = () => {
    if (pendingRemoveId !== null) {
      onRemove(pendingRemoveId);
      setPendingRemoveId(null);
    }
  };

  const handleCancelRemove = () => {
    setPendingRemoveId(null);
  };

  return (
    <>
      <div className="bg-white rounded-lg border border-gray-200 divide-y divide-gray-100 mt-6">
        <div className="px-5 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h2 className="font-sans text-xs font-semibold uppercase tracking-wider text-gray-600">{t('savedIndicators')}</h2>
            {indicators.length > 0 && (
              <span className="px-1.5 py-0.5 bg-primary-100 text-primary-700 text-xs font-bold rounded-full leading-none">
                {indicators.length}
              </span>
            )}
          </div>
          <Link href="/observatorio" className="text-xs font-semibold text-accent-blue hover:underline">
            {t('goToObservatorio')} →
          </Link>
        </div>

        {indicators.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 text-gray-400">
            <ChartIcon />
            <p className="text-sm mt-2 text-gray-600">{t('noSavedIndicators')}</p>
            <p className="text-xs mt-0.5 text-gray-600">{t('savedIndicatorsHint')}</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {indicators.map(ind => (
              <div key={ind.id} className="flex items-center gap-4 px-5 py-3 hover:bg-gray-50 transition-colors">
                <ChartIcon />
                <div className="flex-1 min-w-0">
                  <Link href="/observatorio" title={t('openInObservatorio')} className="text-sm font-medium text-gray-900 hover:text-accent-blue hover:underline truncate block transition-colors">{ind.name}</Link>
                </div>
                <div className="flex gap-3 flex-shrink-0">
                  <button
                    onClick={() => handleRemoveClick(ind.indicatorId)}
                    title={t('removeIndicator')}
                    aria-label={t('removeIndicator')}
                    className="p-1 rounded text-gray-400 hover:text-red-500 transition-colors"
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={pendingRemoveId !== null}
        title={t('removeIndicator')}
        message={t('confirmRemoveIndicator')}
        confirmLabel={t('removeIndicator')}
        cancelLabel={t('cancel')}
        onConfirm={handleConfirmRemove}
        onCancel={handleCancelRemove}
        destructive
      />
    </>
  );
}

