import React, { useState } from 'react';
import Link from 'next/link';
import type { MapBookmark } from '@/types/perfil';
import { ConfirmDialog } from './ConfirmDialog';

interface Props {
  bookmarks: MapBookmark[];
  buildMapUrl: (b: MapBookmark) => string;
  onDelete: (id: string) => void;
  t: (key: string) => string;
}

export function MapBookmarksPanel({ bookmarks, buildMapUrl, onDelete, t }: Props) {
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);

  const handleDeleteClick = (id: string) => {
    setPendingDeleteId(id);
  };

  const handleConfirmDelete = () => {
    if (pendingDeleteId) {
      onDelete(pendingDeleteId);
      setPendingDeleteId(null);
    }
  };

  const handleCancelDelete = () => {
    setPendingDeleteId(null);
  };

  return (
    <>
      <div data-testid="bookmarks-panel" className="bg-white rounded-lg border border-gray-200 divide-y divide-gray-100">
        <div className="px-5 py-3 flex items-center justify-between">
          <h2 className="font-sans text-xs font-semibold uppercase tracking-wider text-gray-600">{t('mapBookmarks')}</h2>
          <Link href="/mapa" className="text-xs font-semibold text-accent-blue hover:underline">
            {t('goToMap')} →
          </Link>
        </div>

        {bookmarks.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 text-gray-400">
            <svg className="w-8 h-8 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
            </svg>
            <p className="text-sm text-gray-600">{t('noBookmarks')}</p>
            <p className="text-xs mt-0.5 text-gray-600">{t('saveBookmarkHint')}</p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {bookmarks.map(bookmark => (
              <div key={bookmark.id} className="flex items-center gap-4 px-5 py-3 hover:bg-gray-50 transition-colors">
                <svg className="w-4 h-4 text-primary-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
                </svg>
                <div className="flex-1 min-w-0">
                  <Link href={buildMapUrl(bookmark)} title={t('openOnMap')} className="text-sm font-medium text-gray-900 hover:text-accent-blue hover:underline truncate block transition-colors">{bookmark.name}</Link>
                  {bookmark.wmsLayerTitle && (
                    <p className="text-xs text-gray-600 truncate">{bookmark.wmsLayerTitle}</p>
                  )}
                </div>
                <p className="text-xs text-gray-600 flex-shrink-0 hidden sm:block">
                  {new Date(bookmark.createdAt).toLocaleDateString()}
                </p>
                <div className="flex gap-3 flex-shrink-0">
                  <button
                    onClick={() => handleDeleteClick(bookmark.id)}
                    title={t('deleteBookmark')}
                    aria-label={t('deleteBookmark')}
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
        open={pendingDeleteId !== null}
        title={t('deleteBookmark')}
        message={t('confirmDeleteBookmark')}
        confirmLabel={t('deleteBookmark')}
        cancelLabel={t('cancel')}
        onConfirm={handleConfirmDelete}
        onCancel={handleCancelDelete}
        destructive
      />
    </>
  );
}

