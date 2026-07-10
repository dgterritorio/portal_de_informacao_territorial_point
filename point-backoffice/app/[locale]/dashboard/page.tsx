'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import useSWR from 'swr';
import apiClient, { analyticsApi } from '@/lib/api';
import { loadRuntimeConfig } from '@/lib/runtimeConfig';
import PerformanceMetricsTable from '@/components/PerformanceMetricsTable';
import TopQueriesTable from '@/components/TopQueriesTable';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts';

interface Stats {
  totalSearches: number;
  avgResponseTime: number;
  cacheHitRate: number;
  totalUsers: number;
  activeUsersLast7Days: number;
  activeUsersLast30Days: number;
  newUsersLast7Days: number;
  newUsersLast30Days: number;
}

interface DailyStats {
  date: string;
  count: number;
  totalResponseTime: number;
  avgResponseTime: number;
}

interface Search {
  timestamp: string;
  responseTimeMs: number;
}

export default function DashboardPage() {
  const t = useTranslations('dashboard');
  const tAnalytics = useTranslations('analytics');
  const tUserStats = useTranslations('users.statistics');
  const [stats, setStats] = useState<Stats>({
    totalSearches: 0,
    avgResponseTime: 0,
    cacheHitRate: 0,
    totalUsers: 0,
    activeUsersLast7Days: 0,
    activeUsersLast30Days: 0,
    newUsersLast7Days: 0,
    newUsersLast30Days: 0,
  });
  const [grafanaUrl, setGrafanaUrl] = useState('https://localhost/grafana/');

  // Fetch analytics data
  const { data: searchData } = useSWR('search-analytics', () =>
    analyticsApi.getSearchAnalytics(7)
  );

  const { data: topQueries } = useSWR('top-queries', () =>
    analyticsApi.getTopQueries(10, 7)
  );

  const { data: performanceData } = useSWR('performance-metrics', () =>
    analyticsApi.getPerformanceMetrics(7)
  );

  const { data: userStats } = useSWR('user-statistics', () =>
    apiClient.get('/api/admin/users/statistics').then((res) => res.data)
  );

  const { data: activeUsers } = useSWR('active-users', () =>
    apiClient.get('/api/admin/users/active').then((res) => res.data),
    { refreshInterval: 30000 } // Refresh every 30 seconds
  );

  const { data: geoData } = useSWR('geo-distribution', () =>
    analyticsApi.getGeoDistribution(10, 7)
  );

  useEffect(() => {
    if (searchData) {
      setStats((prev) => ({
        ...prev,
        totalSearches: searchData.totalSearches || 0,
        avgResponseTime: Math.round(searchData.avgResponseTime || 0),
        cacheHitRate: Math.round((searchData.cacheHitRate || 0) * 100),
      }));
    }
  }, [searchData]);

  useEffect(() => {
    if (userStats) {
      setStats((prev) => ({
        ...prev,
        totalUsers: userStats.totalUsers || 0,
        activeUsersLast7Days: userStats.activeUsersLast7Days || 0,
        activeUsersLast30Days: userStats.activeUsersLast30Days || 0,
        newUsersLast7Days: userStats.newUsersLast7Days || 0,
        newUsersLast30Days: userStats.newUsersLast30Days || 0,
      }));
    }
  }, [userStats]);

  // Load URLs from runtime config
  useEffect(() => {
    loadRuntimeConfig().then((config) => {
      setGrafanaUrl(config.monitoring.grafanaUrl);
    });
  }, []);

  // Transform search data for the chart
  const searchChartData = searchData?.searches
    ? Object.values(
        searchData.searches.reduce((acc: Record<string, DailyStats>, search: Search) => {
          const date = new Date(search.timestamp).toLocaleDateString();
          if (!acc[date]) {
            acc[date] = {
              date,
              count: 0,
              totalResponseTime: 0,
              avgResponseTime: 0,
            };
          }
          acc[date].count += 1;
          acc[date].totalResponseTime += search.responseTimeMs;
          acc[date].avgResponseTime = Math.round(
            acc[date].totalResponseTime / acc[date].count
          );
          return acc;
        }, {})
      )
    : [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">{t('title')}</h1>
        <p className="text-gray-600 mt-1"> {t('description')}</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Total Searches */}
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="flex-shrink-0 bg-indigo-500 rounded-md p-3">
              <svg
                className="h-6 w-6 text-white"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                />
              </svg>
            </div>
            <div className="ml-5 w-0 flex-1">
              <dl>
                <dt className="text-sm font-medium text-gray-500 truncate">
                  {tAnalytics('totalSearches')} (7d)
                </dt>
                <dd className="text-3xl font-semibold text-gray-900">
                  {stats.totalSearches.toLocaleString()}
                </dd>
              </dl>
            </div>
          </div>
        </div>

        {/* Avg Response Time */}
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="flex-shrink-0 bg-green-500 rounded-md p-3">
              <svg
                className="h-6 w-6 text-white"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M13 10V3L4 14h7v7l9-11h-7z"
                />
              </svg>
            </div>
            <div className="ml-5 w-0 flex-1">
              <dl>
                <dt className="text-sm font-medium text-gray-500 truncate">
                  {tAnalytics('avgResponseTime')}
                </dt>
                <dd className="text-3xl font-semibold text-gray-900">
                  {stats.avgResponseTime}ms
                </dd>
              </dl>
            </div>
          </div>
        </div>

        {/* Total Users */}
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="flex-shrink-0 bg-purple-500 rounded-md p-3">
              <svg
                className="h-6 w-6 text-white"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"
                />
              </svg>
            </div>
            <div className="ml-5 w-0 flex-1">
              <dl>
                <dt className="text-sm font-medium text-gray-500 truncate">
                  {t('totalUsers')}
                </dt>
                <dd className="text-3xl font-semibold text-gray-900">
                  {stats.totalUsers.toLocaleString()}
                </dd>
              </dl>
            </div>
          </div>
        </div>

        {/* Active Users (7d) */}
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="flex-shrink-0 bg-blue-500 rounded-md p-3">
              <svg
                className="h-6 w-6 text-white"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6"
                />
              </svg>
            </div>
            <div className="ml-5 w-0 flex-1">
              <dl>
                <dt className="text-sm font-medium text-gray-500 truncate">
                  {tUserStats('activeUsersLast7Days')}
                </dt>
                <dd className="text-3xl font-semibold text-gray-900">
                  {stats.activeUsersLast7Days.toLocaleString()}
                </dd>
              </dl>
            </div>
          </div>
        </div>

        {/* Active Users (30d) */}
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="flex-shrink-0 bg-cyan-500 rounded-md p-3">
              <svg
                className="h-6 w-6 text-white"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
                />
              </svg>
            </div>
            <div className="ml-5 w-0 flex-1">
              <dl>
                <dt className="text-sm font-medium text-gray-500 truncate">
                  {tUserStats('activeUsersLast30Days')}
                </dt>
                <dd className="text-3xl font-semibold text-gray-900">
                  {stats.activeUsersLast30Days.toLocaleString()}
                </dd>
              </dl>
            </div>
          </div>
        </div>

        {/* New Users (7d) */}
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="flex-shrink-0 bg-emerald-500 rounded-md p-3">
              <svg
                className="h-6 w-6 text-white"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M18 9v3m0 0v3m0-3h3m-3 0h-3m-2-5a4 4 0 11-8 0 4 4 0 018 0zM3 20a6 6 0 0112 0v1H3v-1z"
                />
              </svg>
            </div>
            <div className="ml-5 w-0 flex-1">
              <dl>
                <dt className="text-sm font-medium text-gray-500 truncate">
                  {tUserStats('newUsersLast7Days')}
                </dt>
                <dd className="text-3xl font-semibold text-gray-900">
                  {stats.newUsersLast7Days.toLocaleString()}
                </dd>
              </dl>
            </div>
          </div>
        </div>

        {/* New Users (30d) */}
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="flex-shrink-0 bg-teal-500 rounded-md p-3">
              <svg
                className="h-6 w-6 text-white"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
                />
              </svg>
            </div>
            <div className="ml-5 w-0 flex-1">
              <dl>
                <dt className="text-sm font-medium text-gray-500 truncate">
                  {tUserStats('newUsersLast30Days')}
                </dt>
                <dd className="text-3xl font-semibold text-gray-900">
                  {stats.newUsersLast30Days.toLocaleString()}
                </dd>
              </dl>
            </div>
          </div>
        </div>
      </div>

      {/* Active Users Panel */}
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-semibold text-gray-900 flex items-center">
              <span className="inline-block w-2 h-2 bg-green-500 rounded-full mr-2 animate-pulse"></span>
              {t('activeUsersNow')}
            </h2>
            <p className="text-sm text-gray-600 mt-1">
              {t('activeUsersDesc')}
            </p>
          </div>
          <div className="text-right">
            <div className="text-3xl font-bold text-green-600">
              {activeUsers?.length || 0}
            </div>
            <div className="text-xs text-gray-500 mt-1">
              {t('usersOnline')}
            </div>
          </div>
        </div>

        {activeUsers && activeUsers.length > 0 ? (
          <div className="mt-4">
            <div className="flex flex-wrap gap-2">
              {activeUsers.map((username: string, index: number) => (
                <div
                  key={index}
                  className="inline-flex items-center px-3 py-1.5 bg-green-50 text-green-700 rounded-full text-sm font-medium border border-green-200"
                >
                  <span className="inline-block w-1.5 h-1.5 bg-green-500 rounded-full mr-2"></span>
                  {username}
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="mt-4 text-center py-8 text-gray-500">
            <svg className="w-12 h-12 mx-auto mb-2 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
            <p className="text-sm">{t('noActiveUsers')}</p>
          </div>
        )}
      </div>

      {/* Geographic Distribution */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-2">
          {tAnalytics('geoDistribution')}
        </h2>
        <p className="text-sm text-gray-600 mb-4">
          {tAnalytics('geoDistributionDesc')}
        </p>

        {geoData && geoData.totalGeolocatedSearches > 0 ? (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Countries */}
              <div>
                <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                  <svg className="w-4 h-4 mr-2 text-indigo-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  {tAnalytics('country')}
                </h3>
                <div className="space-y-2">
                  {geoData.countries?.slice(0, 5).map((item: { country: string; count: number; percentage: number }, index: number) => (
                      <div key={index} className="flex items-center justify-between">
                        <div className="flex-1">
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-sm font-medium text-gray-900">{item.country || 'Unknown'}</span>
                            <span className="text-sm text-gray-500">{item.count.toLocaleString()}</span>
                          </div>
                          <div className="w-full bg-gray-200 rounded-full h-2">
                            <div
                                className="bg-indigo-500 h-2 rounded-full"
                                style={{ width: `${item.percentage}%` }}
                            />
                          </div>
                        </div>
                      </div>
                  ))}
                </div>
              </div>

              {/* Regions */}
              <div>
                <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                  <svg className="w-4 h-4 mr-2 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                  {tAnalytics('region')}
                </h3>
                <div className="space-y-2">
                  {geoData.regions?.slice(0, 5).map((item: { region: string; country: string; count: number; percentage: number }, index: number) => (
                      <div key={index} className="flex items-center justify-between">
                        <div className="flex-1">
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-sm font-medium text-gray-900">{item.region || 'Unknown'}</span>
                            <span className="text-sm text-gray-500">{item.count.toLocaleString()}</span>
                          </div>
                          <div className="w-full bg-gray-200 rounded-full h-2">
                            <div
                                className="bg-green-500 h-2 rounded-full"
                                style={{ width: `${item.percentage}%` }}
                            />
                          </div>
                        </div>
                      </div>
                  ))}
                </div>
              </div>

              {/* Cities */}
              <div>
                <h3 className="text-sm font-semibold text-gray-700 mb-3 flex items-center">
                  <svg className="w-4 h-4 mr-2 text-purple-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                  </svg>
                  {tAnalytics('city')}
                </h3>
                <div className="space-y-2">
                  {geoData.cities?.slice(0, 5).map((item: { city: string; region: string; country: string; count: number; percentage: number }, index: number) => (
                      <div key={index} className="flex items-center justify-between">
                        <div className="flex-1">
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-sm font-medium text-gray-900">{item.city || 'Unknown'}</span>
                            <span className="text-sm text-gray-500">{item.count.toLocaleString()}</span>
                          </div>
                          <div className="w-full bg-gray-200 rounded-full h-2">
                            <div
                                className="bg-purple-500 h-2 rounded-full"
                                style={{ width: `${item.percentage}%` }}
                            />
                          </div>
                        </div>
                      </div>
                  ))}
                </div>
              </div>
            </div>
        ) : (
            <div className="text-center py-8 text-gray-500">
              <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <p className="mt-2">{tAnalytics('noGeoData')}</p>
            </div>
        )}
      </div>

      {/* Latest Searches */}
      <TopQueriesTable queries={topQueries} t={tAnalytics} />

      {/* Search Trends */}
      {/*<div className="bg-white rounded-lg shadow p-6">*/}
      {/*  <h2 className="text-lg font-semibold text-gray-900 mb-4">*/}
      {/*    {tAnalytics('searchTrends')}*/}
      {/*  </h2>*/}
      {/*  <ResponsiveContainer width="100%" height={300}>*/}
      {/*    <LineChart data={searchChartData}>*/}
      {/*      <CartesianGrid strokeDasharray="3 3" />*/}
      {/*      <XAxis dataKey="date" />*/}
      {/*      <YAxis />*/}
      {/*      <Tooltip />*/}
      {/*      <Legend />*/}
      {/*      <Line*/}
      {/*        type="monotone"*/}
      {/*        dataKey="count"*/}
      {/*        stroke="#4F46E5"*/}
      {/*        name={tAnalytics('searches')}*/}
      {/*        strokeWidth={2}*/}
      {/*      />*/}
      {/*      <Line*/}
      {/*        type="monotone"*/}
      {/*        dataKey="avgResponseTime"*/}
      {/*        stroke="#10B981"*/}
      {/*        name={tAnalytics('avgResponseTime')}*/}
      {/*        strokeWidth={2}*/}
      {/*      />*/}
      {/*    </LineChart>*/}
      {/*  </ResponsiveContainer>*/}
      {/*</div>*/}

      {/* Performance Metrics */}
      <PerformanceMetricsTable endpoints={performanceData?.endpoints} t={tAnalytics} />

    </div>
  );
}

