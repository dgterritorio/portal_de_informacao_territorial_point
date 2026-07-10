'use client';

import { useState, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import apiClient from '@/lib/api';

interface MessageStats {
  totalMessages: number;
  unreadMessages: number;
  systemMessages: number;
  adminMessages: number;
  uniqueRecipients: number;
}

export default function StatsPage() {
  const t = useTranslations('messages');

  const [stats, setStats] = useState<MessageStats | null>(null);
  const [loadingStats, setLoadingStats] = useState(false);

  useEffect(() => {
    const loadStats = async () => {
      setLoadingStats(true);
      try {
        const response = await apiClient.get('/api/user/messages/stats');
        setStats(response.data);
      } catch (error) {
        console.error('Failed to load stats:', error);
      } finally {
        setLoadingStats(false);
      }
    };
    loadStats();
  }, []);

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">{t('statistics')}</h1>
      </div>

      <div className="bg-white rounded-lg shadow-md p-6">
        {loadingStats ? (
          <div className="flex items-center justify-center py-12">
            <div className="animate-spin rounded-full h-12 w-12 border-b-4 border-indigo-600"></div>
          </div>
        ) : stats ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <div className="bg-blue-50 rounded-lg p-6">
              <h3 className="text-sm font-medium text-blue-900 mb-2">{t('totalMessages')}</h3>
              <p className="text-3xl font-bold text-blue-600">{stats.totalMessages}</p>
            </div>
            <div className="bg-yellow-50 rounded-lg p-6">
              <h3 className="text-sm font-medium text-yellow-900 mb-2">{t('unreadMessages')}</h3>
              <p className="text-3xl font-bold text-yellow-600">{stats.unreadMessages}</p>
            </div>
            <div className="bg-green-50 rounded-lg p-6">
              <h3 className="text-sm font-medium text-green-900 mb-2">{t('uniqueRecipients')}</h3>
              <p className="text-3xl font-bold text-green-600">{stats.uniqueRecipients}</p>
            </div>
            <div className="bg-purple-50 rounded-lg p-6">
              <h3 className="text-sm font-medium text-purple-900 mb-2">{t('systemMessages')}</h3>
              <p className="text-3xl font-bold text-purple-600">{stats.systemMessages}</p>
            </div>
            <div className="bg-indigo-50 rounded-lg p-6">
              <h3 className="text-sm font-medium text-indigo-900 mb-2">{t('adminMessages')}</h3>
              <p className="text-3xl font-bold text-indigo-600">{stats.adminMessages}</p>
            </div>

          </div>
        ) : null}
      </div>
    </div>
  );
}

