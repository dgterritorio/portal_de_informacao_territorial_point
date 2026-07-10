'use client';

import { useState, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import apiClient from '@/lib/api';
import { Toast } from '@/components/Toast';
import { useToast } from '@/hooks/useToast';
import { Pagination } from '@/components/Pagination';
import { 
  ChatBubbleLeftRightIcon,
  LightBulbIcon,
  ChartBarIcon,
  MagnifyingGlassIcon,
  PlusIcon
} from '@heroicons/react/24/outline';

interface Feedback {
  id: number;
  username: string;
  email: string;
  feedbackType: string;
  category: string;
  subject: string;
  description: string;
  pageUrl: string;
  userAgent: string;
  status: string;
  priority: string;
  assignedTo: string;
  adminNotes: string;
  createdAt: string;
  updatedAt: string;
  resolvedAt: string;
}

interface Improvement {
  id: number;
  title: string;
  description: string;
  improvementType: string;
  priority: string;
  status: string;
  targetVersion: string;
  estimatedEffort: string;
  assignedTo: string;
  createdBy: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
  startedAt: string;
  completedAt: string;
}

interface FeedbackStats {
  total: number;
  new: number;
  underReview: number;
  planned: number;
  completed: number;
}

interface ImprovementStats {
  total: number;
  planned: number;
  inProgress: number;
  testing: number;
  completed: number;
}

export default function FeedbackPage() {
  const t = useTranslations('feedback');
  const { toast, showToast, hideToast } = useToast();
  const [activeTab, setActiveTab] = useState<'feedback' | 'improvements' | 'statistics'>('feedback');
  const [feedbackList, setFeedbackList] = useState<Feedback[]>([]);
  const [improvements, setImprovements] = useState<Improvement[]>([]);
  const [feedbackStats, setFeedbackStats] = useState<FeedbackStats | null>(null);
  const [improvementStats, setImprovementStats] = useState<ImprovementStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedFeedback, setSelectedFeedback] = useState<Feedback | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [selectedImprovement, setSelectedImprovement] = useState<Improvement | null>(null);
  const [isImprovementModalOpen, setIsImprovementModalOpen] = useState(false);
  const [isCreatingImprovement, setIsCreatingImprovement] = useState(false);
  
  // Pagination state
  const [feedbackPage, setFeedbackPage] = useState(0);
  const [feedbackTotalPages, setFeedbackTotalPages] = useState(0);
  const [feedbackTotalElements, setFeedbackTotalElements] = useState(0);
  const [improvementsPage, setImprovementsPage] = useState(0);
  const [improvementsTotalPages, setImprovementsTotalPages] = useState(0);
  const [improvementsTotalElements, setImprovementsTotalElements] = useState(0);
  const pageSize = 20;

  useEffect(() => {
    if (activeTab === 'feedback') {
      fetchFeedback();
    } else if (activeTab === 'improvements') {
      fetchImprovements();
    } else {
      fetchStatistics();
    }
  }, [activeTab, statusFilter, feedbackPage, improvementsPage]);

  const fetchFeedback = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: feedbackPage.toString(),
        size: pageSize.toString(),
        sort: 'createdAt',
        direction: 'DESC'
      });
      if (search) params.append('search', search);
      if (statusFilter) params.append('status', statusFilter);

      const response = await apiClient.get(`/api/admin/feedback?${params}`);
      setFeedbackList(response.data.content);
      setFeedbackTotalPages(response.data.totalPages);
      setFeedbackTotalElements(response.data.totalElements);
    } catch (error) {
      console.error('Error fetching feedback:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchImprovements = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: improvementsPage.toString(),
        size: pageSize.toString(),
        sort: 'createdAt',
        direction: 'DESC'
      });
      if (search) params.append('search', search);
      if (statusFilter) params.append('status', statusFilter);

      const response = await apiClient.get(`/api/admin/improvements?${params}`);
      setImprovements(response.data.content);
      setImprovementsTotalPages(response.data.totalPages);
      setImprovementsTotalElements(response.data.totalElements);
    } catch (error) {
      console.error('Error fetching improvements:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchStatistics = async () => {
    try {
      setLoading(true);
      const [feedbackRes, improvementRes] = await Promise.all([
        apiClient.get('/api/admin/feedback/statistics'),
        apiClient.get('/api/admin/improvements/statistics')
      ]);
      setFeedbackStats(feedbackRes.data);
      setImprovementStats(improvementRes.data);
    } catch (error) {
      console.error('Error fetching statistics:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (activeTab === 'feedback') {
      setFeedbackPage(0);
      fetchFeedback();
    } else if (activeTab === 'improvements') {
      setImprovementsPage(0);
      fetchImprovements();
    }
  };

  const handleFeedbackClick = async (feedbackId: number) => {
    try {
      const response = await apiClient.get(`/api/admin/feedback/${feedbackId}`);
      setSelectedFeedback(response.data);
      setIsDetailModalOpen(true);
    } catch (error) {
      console.error('Error fetching feedback details:', error);
    }
  };

  const handleUpdateFeedback = async () => {
    if (!selectedFeedback) return;

    try {
      setIsSaving(true);
      const response = await apiClient.put(`/api/admin/feedback/${selectedFeedback.id}`, selectedFeedback);

      // Update the feedback in the list
      setFeedbackList(feedbackList.map(f => f.id === selectedFeedback.id ? response.data : f));
      setIsDetailModalOpen(false);
      setSelectedFeedback(null);
    } catch (error) {
      console.error('Error updating feedback:', error);
      showToast('Failed to update feedback. Please try again.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleImprovementClick = async (improvementId: number) => {
    try {
      const response = await apiClient.get(`/api/admin/improvements/${improvementId}`);
      setSelectedImprovement(response.data);
      setIsCreatingImprovement(false);
      setIsImprovementModalOpen(true);
    } catch (error) {
      console.error('Error fetching improvement details:', error);
    }
  };

  const handleCreateImprovement = () => {
    setSelectedImprovement({
      id: 0,
      title: '',
      description: '',
      improvementType: 'FEATURE',
      priority: 'NORMAL',
      status: 'PLANNED',
      targetVersion: '',
      estimatedEffort: '',
      assignedTo: '',
      createdBy: '',
      notes: '',
      createdAt: '',
      updatedAt: '',
      startedAt: '',
      completedAt: ''
    });
    setIsCreatingImprovement(true);
    setIsImprovementModalOpen(true);
  };

  const handleSaveImprovement = async () => {
    if (!selectedImprovement) return;

    try {
      setIsSaving(true);

      if (isCreatingImprovement) {
        // Create new improvement
        const response = await apiClient.post('/api/admin/improvements', selectedImprovement);
        setImprovements([response.data, ...improvements]);
      } else {
        // Update existing improvement
        const response = await apiClient.put(`/api/admin/improvements/${selectedImprovement.id}`, selectedImprovement);
        setImprovements(improvements.map(i => i.id === selectedImprovement.id ? response.data : i));
      }

      setIsImprovementModalOpen(false);
      setSelectedImprovement(null);
      setIsCreatingImprovement(false);
    } catch (error) {
      console.error('Error saving improvement:', error);
      showToast('Failed to save improvement. Please try again.', 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('pt-PT', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'URGENT': return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
      case 'HIGH': return 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200';
      case 'NORMAL': return 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-200';
      case 'LOW': return 'bg-gray-100 text-gray-800 dark:bg-gray-600 dark:text-gray-200';
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-600 dark:text-gray-200';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'NEW': return 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-200';
      case 'UNDER_REVIEW': return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200';
      case 'PLANNED': return 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-200';
      case 'IN_PROGRESS': return 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-200';
      case 'TESTING': return 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900 dark:text-indigo-200';
      case 'COMPLETED': return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
      case 'REJECTED': return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
      case 'CANCELLED': return 'bg-gray-100 text-gray-800 dark:bg-gray-600 dark:text-gray-200';
      default: return 'bg-gray-100 text-gray-800 dark:bg-gray-600 dark:text-gray-200';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">{t('title')}</h1>
        <p className="text-gray-600 mt-1"> {t('subtitle')}</p>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200 dark:border-gray-700">
        <nav className="-mb-px flex space-x-8">
          <button
            onClick={() => setActiveTab('feedback')}
            className={`py-4 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'feedback'
                ? 'border-indigo-500 text-indigo-600 dark:text-indigo-400'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
            }`}
          >
            <ChatBubbleLeftRightIcon className="h-5 w-5 inline mr-2" />
            {t('feedbackTab')}
          </button>
          <button
            onClick={() => setActiveTab('improvements')}
            className={`py-4 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'improvements'
                ? 'border-indigo-500 text-indigo-600 dark:text-indigo-400'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
            }`}
          >
            <LightBulbIcon className="h-5 w-5 inline mr-2" />
            {t('improvementsTab')}
          </button>
          <button
            onClick={() => setActiveTab('statistics')}
            className={`py-4 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'statistics'
                ? 'border-indigo-500 text-indigo-600 dark:text-indigo-400'
                : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300 dark:text-gray-400 dark:hover:text-gray-300'
            }`}
          >
            <ChartBarIcon className="h-5 w-5 inline mr-2" />
            {t('statisticsTab')}
          </button>
        </nav>
      </div>

      {/* Search and Filters */}
      {(activeTab === 'feedback' || activeTab === 'improvements') && (
        <div className="bg-white shadow rounded-lg p-4">
          <form onSubmit={handleSearch} className="flex gap-4">
            <div className="flex-1">
              <div className="relative">
                <MagnifyingGlassIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={t('searchPlaceholder')}
                  className="pl-10 w-full rounded-lg border border-gray-300 text-gray-700 focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                />
              </div>
            </div>
            <div className="w-48">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full rounded-lg border border-gray-300 text-gray-700 focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
              >
                <option value="">{t('allStatuses')}</option>
                {activeTab === 'feedback' ? (
                  <>
                    <option value="NEW">{t('statusNEW')}</option>
                    <option value="UNDER_REVIEW">{t('statusUNDER_REVIEW')}</option>
                    <option value="PLANNED">{t('statusPLANNED')}</option>
                    <option value="IN_PROGRESS">{t('statusIN_PROGRESS')}</option>
                    <option value="COMPLETED">{t('statusCOMPLETED')}</option>
                    <option value="REJECTED">{t('statusREJECTED')}</option>
                  </>
                ) : (
                  <>
                    <option value="PLANNED">{t('statusPLANNED')}</option>
                    <option value="IN_PROGRESS">{t('statusIN_PROGRESS')}</option>
                    <option value="TESTING">{t('statusTESTING')}</option>
                    <option value="COMPLETED">{t('statusCOMPLETED')}</option>
                    <option value="CANCELLED">{t('statusCANCELLED')}</option>
                  </>
                )}
              </select>
            </div>
            <button
              type="submit"
              className="px-4 py-2 bg-indigo-600 text-white rounded-md hover:bg-indigo-700"
            >
              {t('search')}
            </button>
            {activeTab === 'improvements' && (
              <button
                type="button"
                onClick={handleCreateImprovement}
                className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 flex items-center gap-2"
              >
                <PlusIcon className="h-5 w-5" />
                {t('createImprovement')}
              </button>
            )}
          </form>
        </div>
      )}

      {/* Content */}
      {loading ? (
        <div className="flex justify-center py-12">
          <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
        </div>
      ) : activeTab === 'feedback' ? (
        <div className="bg-white shadow rounded-lg overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{t('subject')}</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{t('type')}</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{t('priority')}</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{t('status')}</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{t('created')}</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {feedbackList.map((feedback) => (
                <tr
                  key={feedback.id}
                  onClick={() => handleFeedbackClick(feedback.id)}
                  className="hover:bg-gray-50 cursor-pointer"
                >
                  <td className="px-6 py-4">
                    <div className="text-sm font-medium text-gray-900">{feedback.subject}</div>
                    <div className="text-sm text-gray-500">{feedback.username || feedback.email}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{t(`type${feedback.feedbackType}`)}</td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-2 py-1 text-xs font-medium rounded ${getPriorityColor(feedback.priority)}`}>
                      {t(`priority${feedback.priority}`)}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-2 py-1 text-xs font-medium rounded ${getStatusColor(feedback.status)}`}>
                      {t(`status${feedback.status}`)}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{formatDate(feedback.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {feedbackTotalPages > 1 && (
            <Pagination
              page={feedbackPage}
              totalPages={feedbackTotalPages}
              totalElements={feedbackTotalElements}
              pageSize={pageSize}
              onPageChange={setFeedbackPage}
            />
          )}
        </div>
      ) : activeTab === 'improvements' ? (
        <div className="bg-white shadow rounded-lg overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{t('title')}</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{t('type')}</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{t('priority')}</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{t('status')}</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{t('version')}</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {improvements.map((improvement) => (
                <tr
                  key={improvement.id}
                  onClick={() => handleImprovementClick(improvement.id)}
                  className="hover:bg-gray-50 cursor-pointer"
                >
                  <td className="px-6 py-4">
                    <div className="text-sm font-medium text-gray-900">{improvement.title}</div>
                    <div className="text-sm text-gray-500">{improvement.createdBy}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{t(`improvementType${improvement.improvementType}`)}</td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-2 py-1 text-xs font-medium rounded ${getPriorityColor(improvement.priority)}`}>
                      {t(`priority${improvement.priority}`)}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-2 py-1 text-xs font-medium rounded ${getStatusColor(improvement.status)}`}>
                      {t(`status${improvement.status}`)}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{improvement.targetVersion || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {improvementsTotalPages > 1 && (
            <Pagination
              page={improvementsPage}
              totalPages={improvementsTotalPages}
              totalElements={improvementsTotalElements}
              pageSize={pageSize}
              onPageChange={setImprovementsPage}
            />
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Feedback Statistics */}
          {feedbackStats && (
            <div className="bg-white shadow rounded-lg p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">{t('feedbackStatistics')}</h3>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-gray-600">{t('total')}</span>
                  <span className="font-semibold text-gray-900">{feedbackStats.total}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">{t('statusNEW')}</span>
                  <span className="font-semibold text-gray-900">{feedbackStats.new}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">{t('statusUNDER_REVIEW')}</span>
                  <span className="font-semibold text-gray-900">{feedbackStats.underReview}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">{t('statusPLANNED')}</span>
                  <span className="font-semibold text-gray-900">{feedbackStats.planned}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">{t('statusCOMPLETED')}</span>
                  <span className="font-semibold text-gray-900">{feedbackStats.completed}</span>
                </div>
              </div>
            </div>
          )}

          {/* Improvement Statistics */}
          {improvementStats && (
            <div className="bg-white shadow rounded-lg p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">{t('improvementStatistics')}</h3>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-gray-600">{t('total')}</span>
                  <span className="font-semibold text-gray-900">{improvementStats.total}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">{t('statusPLANNED')}</span>
                  <span className="font-semibold text-gray-900">{improvementStats.planned}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">{t('statusIN_PROGRESS')}</span>
                  <span className="font-semibold text-gray-900">{improvementStats.inProgress}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">{t('statusTESTING')}</span>
                  <span className="font-semibold text-gray-900">{improvementStats.testing}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">{t('statusCOMPLETED')}</span>
                  <span className="font-semibold text-gray-900">{improvementStats.completed}</span>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Feedback Detail Modal */}
      {isDetailModalOpen && selectedFeedback && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-11/12 max-w-4xl shadow-lg rounded-md bg-white">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold text-gray-900">{t('feedbackDetails')}</h3>
              <button
                onClick={() => {
                  setIsDetailModalOpen(false);
                  setSelectedFeedback(null);
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="space-y-4 max-h-[70vh] overflow-y-auto">
              {/* Read-only Information */}
              <div className="grid grid-cols-2 gap-4 pb-4 border-b">
                <div>
                  <label className="block text-sm font-medium text-gray-700">{t('subject')}</label>
                  <p className="mt-1 text-sm text-gray-900">{selectedFeedback.subject}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">{t('submittedBy')}</label>
                  <p className="mt-1 text-sm text-gray-900">{selectedFeedback.username || selectedFeedback.email || t('anonymous')}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">{t('type')}</label>
                  <p className="mt-1 text-sm text-gray-900">{t(`type${selectedFeedback.feedbackType}`)}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">{t('category')}</label>
                  <p className="mt-1 text-sm text-gray-900">{t(`category${selectedFeedback.category}`)}</p>
                </div>
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-gray-700">{t('description')}</label>
                  <p className="mt-1 text-sm text-gray-900 whitespace-pre-wrap">{selectedFeedback.description}</p>
                </div>
                {selectedFeedback.pageUrl && (
                  <div className="col-span-2">
                    <label className="block text-sm font-medium text-gray-700">{t('pageUrl')}</label>
                    <a href={selectedFeedback.pageUrl} target="_blank" rel="noopener noreferrer" className="mt-1 text-sm text-indigo-600 hover:text-indigo-800 break-all">
                      {selectedFeedback.pageUrl}
                    </a>
                  </div>
                )}
                <div>
                  <label className="block text-sm font-medium text-gray-700">{t('created')}</label>
                  <p className="mt-1 text-sm text-gray-900">{formatDate(selectedFeedback.createdAt)}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">{t('lastUpdated')}</label>
                  <p className="mt-1 text-sm text-gray-900">{formatDate(selectedFeedback.updatedAt)}</p>
                </div>
              </div>

              {/* Editable Fields */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">{t('status')}</label>
                  <select
                    value={selectedFeedback.status}
                    onChange={(e) => setSelectedFeedback({ ...selectedFeedback, status: e.target.value })}
                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm text-gray-600 focus:border-indigo-500 focus:ring-indigo-500"
                  >
                    <option value="NEW">{t('statusNEW')}</option>
                    <option value="UNDER_REVIEW">{t('statusUNDER_REVIEW')}</option>
                    <option value="PLANNED">{t('statusPLANNED')}</option>
                    <option value="IN_PROGRESS">{t('statusIN_PROGRESS')}</option>
                    <option value="COMPLETED">{t('statusCOMPLETED')}</option>
                    <option value="REJECTED">{t('statusREJECTED')}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">{t('priority')}</label>
                  <select
                    value={selectedFeedback.priority}
                    onChange={(e) => setSelectedFeedback({ ...selectedFeedback, priority: e.target.value })}
                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm text-gray-600 focus:border-indigo-500 focus:ring-indigo-500"
                  >
                    <option value="LOW">{t('priorityLOW')}</option>
                    <option value="NORMAL">{t('priorityNORMAL')}</option>
                    <option value="HIGH">{t('priorityHIGH')}</option>
                    <option value="URGENT">{t('priorityURGENT')}</option>
                  </select>
                </div>
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-gray-700">{t('assignTo')}</label>
                  <input
                    type="text"
                    value={selectedFeedback.assignedTo || ''}
                    onChange={(e) => setSelectedFeedback({ ...selectedFeedback, assignedTo: e.target.value })}
                    placeholder={t('assignToPlaceholder')}
                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm text-gray-600 focus:border-indigo-500 focus:ring-indigo-500"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-gray-700">{t('adminNotes')}</label>
                  <textarea
                    value={selectedFeedback.adminNotes || ''}
                    onChange={(e) => setSelectedFeedback({ ...selectedFeedback, adminNotes: e.target.value })}
                    rows={4}
                    placeholder={t('adminNotesPlaceholder')}
                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm text-gray-600 focus:border-indigo-500 focus:ring-indigo-500"
                  />
                </div>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="flex justify-end gap-3 mt-6 pt-4 border-t">
              <button
                onClick={() => {
                  setIsDetailModalOpen(false);
                  setSelectedFeedback(null);
                }}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
                disabled={isSaving}
              >
                {t('cancel')}
              </button>
              <button
                onClick={handleUpdateFeedback}
                className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-md hover:bg-indigo-700 disabled:opacity-50"
                disabled={isSaving}
              >
                {isSaving ? t('saving') : t('saveChanges')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Improvement Detail/Create Modal */}
      {isImprovementModalOpen && selectedImprovement && (
        <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
          <div className="relative top-20 mx-auto p-5 border w-11/12 max-w-4xl shadow-lg rounded-md bg-white">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-semibold text-gray-900">
                {isCreatingImprovement ? t('createImprovement') : t('improvementDetails')}
              </h3>
              <button
                onClick={() => {
                  setIsImprovementModalOpen(false);
                  setSelectedImprovement(null);
                  setIsCreatingImprovement(false);
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="space-y-4 max-h-[70vh] overflow-y-auto">
              {/* Editable Fields */}
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-gray-700">{t('title')} <span className="text-red-500">*</span></label>
                  <input
                    type="text"
                    value={selectedImprovement.title}
                    onChange={(e) => setSelectedImprovement({ ...selectedImprovement, title: e.target.value })}
                    placeholder={t('improvementTitlePlaceholder')}
                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 text-gray-700"
                    required
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-gray-700">{t('description')} <span className="text-red-500">*</span></label>
                  <textarea
                    value={selectedImprovement.description}
                    onChange={(e) => setSelectedImprovement({ ...selectedImprovement, description: e.target.value })}
                    rows={4}
                    placeholder={t('improvementDescriptionPlaceholder')}
                    className="mt-1 block w-full rounded-md text-gray-600  border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
                    required
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">{t('improvementType')}</label>
                  <select
                    value={selectedImprovement.improvementType}
                    onChange={(e) => setSelectedImprovement({ ...selectedImprovement, improvementType: e.target.value })}
                    className="mt-1 block w-full rounded-md text-gray-600 border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
                  >
                    <option value="FEATURE">{t('improvementTypeFEATURE')}</option>
                    <option value="ENHANCEMENT">{t('improvementTypeENHANCEMENT')}</option>
                    <option value="BUG_FIX">{t('improvementTypeBUG_FIX')}</option>
                    <option value="PERFORMANCE">{t('improvementTypePERFORMANCE')}</option>
                    <option value="ACCESSIBILITY">{t('improvementTypeACCESSIBILITY')}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">{t('priority')}</label>
                  <select
                    value={selectedImprovement.priority}
                    onChange={(e) => setSelectedImprovement({ ...selectedImprovement, priority: e.target.value })}
                    className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 text-gray-700"
                  >
                    <option value="LOW">{t('priorityLOW')}</option>
                    <option value="NORMAL">{t('priorityNORMAL')}</option>
                    <option value="HIGH">{t('priorityHIGH')}</option>
                    <option value="URGENT">{t('priorityURGENT')}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">{t('status')}</label>
                  <select
                    value={selectedImprovement.status}
                    onChange={(e) => setSelectedImprovement({ ...selectedImprovement, status: e.target.value })}
                    className="mt-1 block w-full rounded-md text-gray-600  border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
                  >
                    <option value="PLANNED">{t('statusPLANNED')}</option>
                    <option value="IN_PROGRESS">{t('statusIN_PROGRESS')}</option>
                    <option value="TESTING">{t('statusTESTING')}</option>
                    <option value="COMPLETED">{t('statusCOMPLETED')}</option>
                    <option value="CANCELLED">{t('statusCANCELLED')}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">{t('targetVersion')}</label>
                  <input
                    type="text"
                    value={selectedImprovement.targetVersion || ''}
                    onChange={(e) => setSelectedImprovement({ ...selectedImprovement, targetVersion: e.target.value })}
                    placeholder={t('targetVersionPlaceholder')}
                    className="mt-1 block w-full rounded-md text-gray-600 border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">{t('estimatedEffort')}</label>
                  <input
                    type="text"
                    value={selectedImprovement.estimatedEffort || ''}
                    onChange={(e) => setSelectedImprovement({ ...selectedImprovement, estimatedEffort: e.target.value })}
                    placeholder={t('estimatedEffortPlaceholder')}
                    className="mt-1 block w-full rounded-md text-gray-600 border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">{t('assignTo')}</label>
                  <input
                    type="text"
                    value={selectedImprovement.assignedTo || ''}
                    onChange={(e) => setSelectedImprovement({ ...selectedImprovement, assignedTo: e.target.value })}
                    placeholder={t('assignToPlaceholder')}
                    className="mt-1 block w-full rounded-md text-gray-600 border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-sm font-medium text-gray-700">{t('notes')}</label>
                  <textarea
                    value={selectedImprovement.notes || ''}
                    onChange={(e) => setSelectedImprovement({ ...selectedImprovement, notes: e.target.value })}
                    rows={3}
                    placeholder={t('notesPlaceholder')}
                    className="mt-1 block w-full rounded-md text-gray-600 border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500"
                  />
                </div>
              </div>

              {/* Read-only metadata for existing improvements */}
              {!isCreatingImprovement && (
                <div className="grid grid-cols-2 gap-4 pt-4 border-t">
                  <div>
                    <label className="block text-sm font-medium text-gray-700">{t('createdBy')}</label>
                    <p className="mt-1 text-sm text-gray-900">{selectedImprovement.createdBy}</p>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700">{t('created')}</label>
                    <p className="mt-1 text-sm text-gray-900">{formatDate(selectedImprovement.createdAt)}</p>
                  </div>
                </div>
              )}
            </div>

            {/* Modal Actions */}
            <div className="flex justify-end gap-3 mt-6 pt-4 border-t">
              <button
                onClick={() => {
                  setIsImprovementModalOpen(false);
                  setSelectedImprovement(null);
                  setIsCreatingImprovement(false);
                }}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
                disabled={isSaving}
              >
                {t('cancel')}
              </button>
              <button
                onClick={handleSaveImprovement}
                className="px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-md hover:bg-indigo-700 disabled:opacity-50"
                disabled={isSaving || !selectedImprovement.title || !selectedImprovement.description}
              >
                {isSaving ? t('saving') : isCreatingImprovement ? t('create') : t('saveChanges')}
              </button>
            </div>
          </div>
        </div>
      )}

      <Toast toast={toast} onClose={hideToast} />
    </div>
  );
}

