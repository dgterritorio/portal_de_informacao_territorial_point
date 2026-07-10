'use client';

import { useState, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import apiClient from '@/lib/api';
import { 
  UserIcon,
  ChartBarIcon,
  ClockIcon,
  ArrowTrendingUpIcon
} from '@heroicons/react/24/outline';

interface UserStatistics {
  totalUsers: number;
  activeUsersLast7Days: number;
  activeUsersLast30Days: number;
  newUsersLast7Days: number;
  newUsersLast30Days: number;
  totalSearches: number;
  totalMessages: number;
  totalAlerts: number;
  totalFeedback: number;
}

export default function UserStatisticsPage() {
  const t = useTranslations('users.statistics');
  const tCommon = useTranslations('common');
  const [stats, setStats] = useState<UserStatistics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStatistics();
  }, []);

  const fetchStatistics = async () => {
    try {
      setLoading(true);
      const response = await apiClient.get('/api/admin/users/statistics');
      setStats(response.data);
    } catch (error) {
      console.error('Error fetching statistics:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">{tCommon('error')}</p>
      </div>
    );
  }

  const StatCard = ({
    title,
    value,
    icon: Icon,
    color
  }: {
    title: string;
    value: number;
    icon: any;
    color: string;
  }) => (
    <div className="bg-white rounded-lg shadow p-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-600">{title}</p>
          <p className="mt-2 text-3xl font-bold text-gray-900">
            {value != null ? value.toLocaleString() : '0'}
          </p>
        </div>
        <div className={`p-3 rounded-full ${color}`}>
          <Icon className="h-8 w-8 text-white" />
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            {t('title')}
          </h1>
          <p className="mt-1 text-sm text-gray-600">
            {t('subtitle')}
          </p>
        </div>
        <a
          href="/backoffice/dashboard/users"
          className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-lg shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
        >
          {t('backToUsers')}
        </a>
      </div>

      {/* User Statistics */}
      <div>
        <h2 className="text-lg font-semibold text-gray-900 mb-4">
          {t('userMetrics')}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/*<StatCard*/}
          {/*  title={t('totalUsers')}*/}
          {/*  value={stats.totalUsers}*/}
          {/*  icon={UserIcon}*/}
          {/*  color="bg-indigo-600"*/}
          {/*/>*/}
          <StatCard
            title={t('activeUsersLast7Days')}
            value={stats.activeUsersLast7Days}
            icon={ArrowTrendingUpIcon}
            color="bg-indigo-500"
          />
          <StatCard
            title={t('activeUsersLast30Days')}
            value={stats.activeUsersLast30Days}
            icon={ChartBarIcon}
            color="bg-indigo-400"
          />
          <StatCard
            title={t('newUsersLast7Days')}
            value={stats.newUsersLast7Days}
            icon={ClockIcon}
            color="bg-indigo-700"
          />
          <StatCard
            title={t('newUsersLast30Days')}
            value={stats.newUsersLast30Days}
            icon={ClockIcon}
            color="bg-indigo-800"
          />
        </div>
      </div>

      {/* Activity Statistics */}
      {/*<div>*/}
      {/*  <h2 className="text-lg font-semibold text-gray-900 mb-4">*/}
      {/*    {t('activityMetrics')}*/}
      {/*  </h2>*/}
      {/*  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">*/}
      {/*    <StatCard*/}
      {/*      title={t('totalSearches')}*/}
      {/*      value={stats.totalSearches}*/}
      {/*      icon={ChartBarIcon}*/}
      {/*      color="bg-indigo-500"*/}
      {/*    />*/}
      {/*    <StatCard*/}
      {/*      title={t('totalMessages')}*/}
      {/*      value={stats.totalMessages}*/}
      {/*      icon={ChartBarIcon}*/}
      {/*      color="bg-indigo-600"*/}
      {/*    />*/}
      {/*    <StatCard*/}
      {/*      title={t('totalAlerts')}*/}
      {/*      value={stats.totalAlerts}*/}
      {/*      icon={ChartBarIcon}*/}
      {/*      color="bg-indigo-700"*/}
      {/*    />*/}
      {/*    <StatCard*/}
      {/*      title={t('totalFeedback')}*/}
      {/*      value={stats.totalFeedback}*/}
      {/*      icon={ChartBarIcon}*/}
      {/*      color="bg-indigo-800"*/}
      {/*    />*/}
      {/*  </div>*/}
      {/*</div>*/}
    </div>
  );
}

