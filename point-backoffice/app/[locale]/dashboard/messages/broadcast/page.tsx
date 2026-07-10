'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import apiClient from '@/lib/api';

export default function BroadcastPage() {
  const t = useTranslations('messages');
  const tCommon = useTranslations('common');

  const [subject, setSubject] = useState('');
  const [content, setContent] = useState('');
  const [sending, setSending] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const handleBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    setSuccessMessage('');
    setErrorMessage('');
    try {
      const response = await apiClient.post('/api/user/messages/broadcast', { subject, content });
      setSuccessMessage(t('broadcastSent', { count: response.data.count }));
      setSubject('');
      setContent('');
    } catch (error: any) {
      setErrorMessage(error.response?.data?.message || t('sendError'));
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">{t('broadcast')}</h1>
      </div>

      {successMessage && (
        <div className="mb-6 bg-green-50 border border-green-200 text-green-800 px-4 py-3 rounded-lg">{successMessage}</div>
      )}
      {errorMessage && (
        <div className="mb-6 bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-lg">{errorMessage}</div>
      )}

      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="mb-4 bg-yellow-50 border border-yellow-200 text-yellow-800 px-4 py-3 rounded-lg">
          <p className="font-medium">{t('broadcastWarning')}</p>
        </div>

        <form onSubmit={handleBroadcast} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">{t('subject')}</label>
            <input type="text" value={subject} onChange={(e) => setSubject(e.target.value)} required
              className="w-full px-4 py-2 border border-gray-300 text-gray-700 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              placeholder={t('subjectPlaceholder')} />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">{t('content')}</label>
            <textarea value={content} onChange={(e) => setContent(e.target.value)} required rows={6}
              className="w-full px-4 py-2 border border-gray-300 text-gray-700 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              placeholder={t('contentPlaceholder')} />
          </div>

          <button type="submit" disabled={sending}
            className="w-full bg-red-600 text-white px-6 py-3 rounded-lg hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed font-medium">
            {sending ? tCommon('loading') : t('sendBroadcast')}
          </button>
        </form>
      </div>
    </div>
  );
}

