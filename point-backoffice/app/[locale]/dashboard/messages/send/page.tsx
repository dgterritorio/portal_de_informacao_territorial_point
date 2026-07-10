'use client';

import { useState } from 'react';
import { useTranslations } from 'next-intl';
import apiClient from '@/lib/api';

export default function SendMessagePage() {
  const t = useTranslations('messages');
  const tCommon = useTranslations('common');

  const [recipientUsername, setRecipientUsername] = useState('');
  const [recipientUserId, setRecipientUserId] = useState('');
  const [subject, setSubject] = useState('');
  const [content, setContent] = useState('');
  const [sending, setSending] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const [userSuggestions, setUserSuggestions] = useState<Array<{ id: string; username: string; email: string; firstName: string; lastName: string }>>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);

  const searchUsers = async (query: string) => {
    if (!query || query.length < 2) {
      setUserSuggestions([]);
      setShowSuggestions(false);
      return;
    }
    setLoadingSuggestions(true);
    try {
      const response = await apiClient.get('/api/admin/users', {
        params: { realm: 'point-frontend', search: query, page: 0, size: 10 },
      });
      setUserSuggestions(response.data.content || []);
      setShowSuggestions(true);
    } catch {
      setUserSuggestions([]);
    } finally {
      setLoadingSuggestions(false);
    }
  };

  const handleRecipientChange = (value: string) => {
    setRecipientUsername(value);
    setRecipientUserId(''); // clear any previously selected ID when typing manually
    searchUsers(value);
  };

  const selectUser = (id: string, username: string) => {
    setRecipientUserId(id);
    setRecipientUsername(username);
    setShowSuggestions(false);
    setUserSuggestions([]);
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    setSuccessMessage('');
    setErrorMessage('');
    try {
      await apiClient.post('/api/user/messages/send', { recipientUserId, subject, content });
      setSuccessMessage(t('messageSent'));
      setRecipientUsername('');
      setRecipientUserId('');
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
        <h1 className="text-2xl font-bold text-gray-900">{t('sendMessage')}</h1>
      </div>

      {successMessage && (
        <div className="mb-6 bg-green-50 border border-green-200 text-green-800 px-4 py-3 rounded-lg">{successMessage}</div>
      )}
      {errorMessage && (
        <div className="mb-6 bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-lg">{errorMessage}</div>
      )}

      <div className="bg-white rounded-lg shadow-md p-6">
        <form onSubmit={handleSendMessage} className="space-y-6">
          <div className="relative">
            <label className="block text-sm font-medium text-gray-700 mb-2">{t('recipientUsername')}</label>
            <input
              type="text"
              value={recipientUsername}
              onChange={(e) => handleRecipientChange(e.target.value)}
              onFocus={() => { if (recipientUsername.length >= 2 && userSuggestions.length > 0) setShowSuggestions(true); }}
              onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
              required
              autoComplete="off"
              className="w-full px-4 py-2 border text-gray-700 border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              placeholder={t('recipientPlaceholder')}
            />
            {loadingSuggestions && (
              <div className="absolute right-3 top-10 text-gray-400">
                <svg className="animate-spin h-5 w-5" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
              </div>
            )}
            {showSuggestions && userSuggestions.length > 0 && (
              <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg max-h-60 overflow-y-auto">
                {userSuggestions.map((user, index) => (
                  <button key={index} type="button" onClick={() => selectUser(user.id, user.username)}
                    className="w-full px-4 py-3 text-left hover:bg-indigo-50 focus:bg-indigo-50 focus:outline-none border-b border-gray-100 last:border-b-0">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="font-medium text-gray-900">{user.username}</div>
                        {(user.firstName || user.lastName) && <div className="text-sm text-gray-600">{user.firstName} {user.lastName}</div>}
                        {user.email && <div className="text-xs text-gray-500">{user.email}</div>}
                      </div>
                      <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                    </div>
                  </button>
                ))}
              </div>
            )}
            {showSuggestions && !loadingSuggestions && recipientUsername.length >= 2 && userSuggestions.length === 0 && (
              <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg p-4 text-center text-gray-500 text-sm">
                {t('noUsersFound') || 'No users found'}
              </div>
            )}
          </div>



          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">{t('subject')}</label>
            <input type="text" value={subject} onChange={(e) => setSubject(e.target.value)} required
              className="w-full px-4 py-2 border text-gray-700 border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              placeholder={t('subjectPlaceholder')} />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">{t('content')}</label>
            <textarea value={content} onChange={(e) => setContent(e.target.value)} required rows={6}
              className="w-full px-4 py-2 border text-gray-700 border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              placeholder={t('contentPlaceholder')} />
          </div>

          <button type="submit" disabled={sending || !recipientUserId}
            className="w-full bg-indigo-600 text-white px-6 py-3 rounded-lg hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed font-medium">
            {sending ? tCommon('loading') : t('send')}
          </button>
        </form>
      </div>
    </div>
  );
}
