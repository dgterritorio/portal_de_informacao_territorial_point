'use client';

import { useState, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import apiClient from '@/lib/api';
import { Pagination } from '@/components/Pagination';

interface Message {
  id: number;
  recipientUsername: string;
  subject: string;
  content: string;
  createdAt: string;
  broadcastGroupId?: string;
  recipientCount?: number;
}

export default function HistoryPage() {
  const t = useTranslations('messages');

  const [sentMessages, setSentMessages] = useState<Message[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [deletingMessageId, setDeletingMessageId] = useState<number | null>(null);
  const [historySearch, setHistorySearch] = useState('');
  const [historyFilterType, setHistoryFilterType] = useState<'all' | 'broadcast' | 'individual'>('all');
  
  // Pagination state
  const [page, setPage] = useState(0);
  const pageSize = 20;

  useEffect(() => { loadSentMessages(); }, []);

  const loadSentMessages = async () => {
    setLoadingHistory(true);
    try {
      const response = await apiClient.get('/api/user/messages/sent?limit=50');
      setSentMessages(response.data);
    } catch (error) {
      console.error('Failed to load sent messages:', error);
    } finally {
      setLoadingHistory(false);
    }
  };

  const handleDeleteMessage = async (messageId: number) => {
    if (!confirm(t('confirmDelete'))) return;
    setDeletingMessageId(messageId);
    setErrorMessage('');
    setSuccessMessage('');
    try {
      await apiClient.delete(`/api/user/messages/${messageId}`);
      setSuccessMessage(t('deleteSuccess'));
      setSentMessages(prev => prev.filter(m => m.id !== messageId));
    } catch {
      setErrorMessage(t('deleteFailed'));
    } finally {
      setDeletingMessageId(null);
    }
  };

  const filteredMessages = sentMessages.filter(m => {
    const isBroadcast = !!m.broadcastGroupId;
    if (historyFilterType === 'broadcast' && !isBroadcast) return false;
    if (historyFilterType === 'individual' && isBroadcast) return false;
    if (historySearch.trim()) {
      const q = historySearch.toLowerCase();
      if (!m.subject.toLowerCase().includes(q) && !m.content.toLowerCase().includes(q)) return false;
    }
    return true;
  });

  // Reset page when search/filter changes
  useEffect(() => {
    setPage(0);
  }, [historySearch, historyFilterType]);

  // Calculate pagination values
  const totalPages = Math.ceil(filteredMessages.length / pageSize);
  const paginatedMessages = filteredMessages.slice(page * pageSize, (page + 1) * pageSize);

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">{t('history')}</h1>
      </div>

      {successMessage && (
        <div className="mb-4 bg-green-50 border border-green-200 text-green-800 px-4 py-3 rounded-lg">{successMessage}</div>
      )}
      {errorMessage && (
        <div className="mb-4 bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-lg">{errorMessage}</div>
      )}

      <div className="bg-white rounded-lg shadow-md p-6">
        {/* Toolbar */}
        <div className="flex flex-col sm:flex-row gap-3 mb-5">
          <div className="relative flex-1">
            <svg className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-4.35-4.35M17 11A6 6 0 1 0 5 11a6 6 0 0 0 12 0z" />
            </svg>
            <input type="text" value={historySearch} onChange={e => setHistorySearch(e.target.value)}
              placeholder={t('searchHistory')}
              className="w-full pl-9 pr-3 py-2 text-sm border border-gray-300 rounded-lg text-gray-700 focus:ring-2 focus:ring-indigo-500 focus:border-transparent" />
          </div>

          <div className="flex rounded-lg border border-gray-300 overflow-hidden text-sm font-medium">
            {(['all', 'broadcast', 'individual'] as const).map(type => (
              <button key={type} onClick={() => setHistoryFilterType(type)}
                className={`px-3 py-2 ${historyFilterType === type ? 'bg-indigo-600 text-white' : 'bg-white text-gray-600 hover:bg-gray-50'}`}>
                {type === 'all' ? t('filterAll') : type === 'broadcast' ? t('filterBroadcast') : t('filterIndividual')}
              </button>
            ))}
          </div>

          <button onClick={loadSentMessages} disabled={loadingHistory}
            className="px-3 py-2 text-sm border border-gray-300 rounded-lg text-gray-600 hover:bg-gray-50 disabled:opacity-50" title={t('refresh')}>
            <svg className={`w-4 h-4 ${loadingHistory ? 'animate-spin' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
          </button>
        </div>



        {loadingHistory ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-4 border-indigo-600"></div>
          </div>
        ) : sentMessages.length === 0 ? (
          <div className="text-center py-12 text-gray-500">{t('noSentMessages')}</div>
        ) : filteredMessages.length === 0 ? (
          <div className="text-center py-12 text-gray-400 text-sm">{t('noResults')}</div>
        ) : (
          <div className="divide-y divide-gray-100">
            {paginatedMessages.map((message) => {
              const isBroadcast = !!message.broadcastGroupId;
              const count = message.recipientCount ?? 1;
              return (
                <div key={message.id} className="py-4 flex items-start gap-3 group">
                  <div className={`mt-0.5 flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${isBroadcast ? 'bg-purple-100 text-purple-600' : 'bg-blue-100 text-blue-600'}`}>
                    {isBroadcast ? (
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5.882V19.24a1.76 1.76 0 01-3.417.592l-2.147-6.15M18 13a3 3 0 100-6M5.436 13.683A4.001 4.001 0 017 6h1.832c4.1 0 7.625-1.234 9.168-3v14c-1.543-1.766-5.067-3-9.168-3H7a3.988 3.988 0 01-1.564-.317z" />
                      </svg>
                    ) : (
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                      </svg>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${isBroadcast ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'}`}>
                        {isBroadcast ? t('broadcastBadge') : t('individualBadge')}
                      </span>
                      <h3 className="text-sm font-medium text-gray-900 truncate">{message.subject}</h3>
                    </div>
                    <p className="text-xs text-gray-500 mb-1 line-clamp-1">{message.content}</p>
                    <div className="flex items-center gap-3 text-xs text-gray-400">
                      <span>{new Date(message.createdAt).toLocaleString()}</span>
                      {isBroadcast ? (
                        <span className="font-medium text-purple-600">{t('recipients', { count })}</span>
                      ) : (
                        <span>{t('to')}: <span className="font-medium text-gray-600">{message.recipientUsername}</span></span>
                      )}
                    </div>
                  </div>
                  {!isBroadcast && (
                    <button onClick={() => handleDeleteMessage(message.id)} disabled={deletingMessageId === message.id}
                      className="opacity-0 group-hover:opacity-100 transition-opacity text-red-500 hover:text-red-700 disabled:opacity-30 p-1 flex-shrink-0"
                      title={t('deleteMessage')}>
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                      </svg>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <Pagination
            page={page}
            totalPages={totalPages}
            totalElements={filteredMessages.length}
            pageSize={pageSize}
            onPageChange={setPage}
          />
        )}
      </div>
    </div>
  );
}
