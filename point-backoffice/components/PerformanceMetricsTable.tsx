'use client';

import { useState, useMemo } from 'react';

interface EndpointMetric {
  endpoint: string;
  totalRequests: number;
  avgResponseTime: number;
  errorRate: number;
}

type SortField = 'endpoint' | 'totalRequests' | 'avgResponseTime' | 'successRate';
type SortOrder = 'asc' | 'desc';

interface PerformanceMetricsTableProps {
  endpoints: EndpointMetric[] | undefined;
  t: (key: string) => string;
}

const PAGE_SIZE = 10;

export default function PerformanceMetricsTable({ endpoints, t }: PerformanceMetricsTableProps) {
  const [sortField, setSortField] = useState<SortField>('avgResponseTime');
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc');
  const [currentPage, setCurrentPage] = useState(1);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('desc');
    }
    setCurrentPage(1);
  };

  const sortedEndpoints = useMemo(() => {
    if (!endpoints) return [];
    
    return [...endpoints].sort((a, b) => {
      let comparison = 0;
      switch (sortField) {
        case 'endpoint':
          comparison = a.endpoint.localeCompare(b.endpoint);
          break;
        case 'totalRequests':
          comparison = a.totalRequests - b.totalRequests;
          break;
        case 'avgResponseTime':
          comparison = a.avgResponseTime - b.avgResponseTime;
          break;
        case 'successRate':
          const successRateA = (1 - a.errorRate) * 100;
          const successRateB = (1 - b.errorRate) * 100;
          comparison = successRateA - successRateB;
          break;
      }
      return sortOrder === 'asc' ? comparison : -comparison;
    });
  }, [endpoints, sortField, sortOrder]);

  const totalPages = Math.ceil(sortedEndpoints.length / PAGE_SIZE);
  const startIndex = (currentPage - 1) * PAGE_SIZE;
  const endIndex = Math.min(startIndex + PAGE_SIZE, sortedEndpoints.length);
  const paginatedEndpoints = sortedEndpoints.slice(startIndex, endIndex);

  const SortIndicator = ({ field }: { field: SortField }) => {
    if (sortField !== field) {
      return (
        <svg className="w-4 h-4 ml-1 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16V4m0 0L3 8m4-4l4 4m6 0v12m0 0l4-4m-4 4l-4-4" />
        </svg>
      );
    }
    return sortOrder === 'asc' ? (
      <svg className="w-4 h-4 ml-1 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" />
      </svg>
    ) : (
      <svg className="w-4 h-4 ml-1 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
      </svg>
    );
  };

  if (!endpoints || endpoints.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">
          {t('apiPerformance')}
        </h2>
        <div className="text-center py-8 text-gray-500">
          <p>{t('noEndpoints')}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <h2 className="text-lg font-semibold text-gray-900 mb-4">
        {t('apiPerformance')}
      </h2>
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-200">
          <thead className="bg-gray-50">
            <tr>
              <th
                className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 select-none"
                onClick={() => handleSort('endpoint')}
              >
                <div className="flex items-center">
                  {t('endpoint')}
                  <SortIndicator field="endpoint" />
                </div>
              </th>
              <th
                className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 select-none"
                onClick={() => handleSort('totalRequests')}
              >
                <div className="flex items-center">
                  {t('totalCalls')}
                  <SortIndicator field="totalRequests" />
                </div>
              </th>
              <th
                className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 select-none"
                onClick={() => handleSort('avgResponseTime')}
              >
                <div className="flex items-center">
                  {t('avgResponseTimeShort')}
                  <SortIndicator field="avgResponseTime" />
                </div>
              </th>
              <th
                className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 select-none"
                onClick={() => handleSort('successRate')}
              >
                <div className="flex items-center">
                  {t('successRate')}
                  <SortIndicator field="successRate" />
                </div>
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-200">
            {paginatedEndpoints.map((endpoint, index) => {
              const successRate = (1 - endpoint.errorRate) * 100;
              const isSlow = endpoint.avgResponseTime > 150;
              const isLowSuccess = successRate < 90;
              const hasIssue = isSlow || isLowSuccess;

              return (
                <tr
                  key={index}
                  className={hasIssue ? 'bg-red-50' : ''}
                >
                  <td className={`px-6 py-4 whitespace-nowrap text-sm font-medium ${hasIssue ? 'text-red-900' : 'text-gray-900'}`}>
                    {endpoint.endpoint}
                  </td>
                  <td className={`px-6 py-4 whitespace-nowrap text-sm ${hasIssue ? 'text-red-700' : 'text-gray-500'}`}>
                    {endpoint.totalRequests.toLocaleString()}
                  </td>
                  <td className={`px-6 py-4 whitespace-nowrap text-sm ${hasIssue ? 'text-red-700' : 'text-gray-500'}`}>
                    <span className={isSlow ? 'font-semibold' : ''}>
                      {Math.round(endpoint.avgResponseTime)}ms
                    </span>
                    {isSlow && (
                      <span className="ml-2 text-xs text-red-600">⚠️</span>
                    )}
                  </td>
                  <td className={`px-6 py-4 whitespace-nowrap text-sm ${hasIssue ? 'text-red-700' : 'text-gray-500'}`}>
                    <span
                      className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                        successRate >= 95
                          ? 'bg-green-100 text-green-800'
                          : successRate >= 90
                          ? 'bg-yellow-100 text-yellow-800'
                          : 'bg-red-100 text-red-800'
                      }`}
                    >
                      {successRate.toFixed(1)}%
                    </span>
                    {isLowSuccess && (
                      <span className="ml-2 text-xs text-red-600">⚠️</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      
      {totalPages > 1 && (
        <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-200">
          <div className="text-sm text-gray-500">
            {t('showing')} {startIndex + 1} {t('to')} {endIndex} {t('of')} {sortedEndpoints.length} {t('results')}
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="px-3 py-1 text-sm font-medium rounded-md border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {t('previous')}
            </button>
            <button
              onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="px-3 py-1 text-sm font-medium rounded-md border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {t('next')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}