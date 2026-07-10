'use client';

import React, { useState } from 'react';
import { useTranslations } from 'next-intl';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/useToast';
import { Toast } from '@/components/Toast';

interface FeedbackModalProps {
  isOpen: boolean;
  onClose: () => void;
  searchQuery?: string;
  resultsCount?: number;
}

type FoundStatus = 'yes' | 'no' | 'partially' | null;

export const FeedbackModal: React.FC<FeedbackModalProps> = ({
  isOpen,
  onClose,
  searchQuery,
  resultsCount,
}) => {
  const t = useTranslations('feedback');
  const { isAuthenticated, getToken, user, login } = useAuth();
  const { toast, showToast, hideToast } = useToast();
  const [foundStatus, setFoundStatus] = useState<FoundStatus>(null);
  const [satisfaction, setSatisfaction] = useState<number>(0);
  const [suggestions, setSuggestions] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccessNotification, setShowSuccessNotification] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!foundStatus || satisfaction === 0) {
      return;
    }

    setIsSubmitting(true);

    try {
      // Get authentication token
      const token = getToken();
      if (!token) {
        throw new Error('Authentication required');
      }

      // Map the modal data to the backend DTO structure
      const feedbackDto = {
        feedbackType: 'OTHER', // Default type for search feedback
        category: 'USABILITY', // Search experience is a usability concern
        subject: `Search Feedback: "${searchQuery || 'General feedback'}"`,
        description: buildDescription(),
        pageUrl: typeof window !== 'undefined' ? window.location.href : undefined,
        userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : undefined,
        priority: satisfaction <= 2 ? 'HIGH' : 'NORMAL', // Low satisfaction = high priority
      };

      // Send to backend API (user endpoint - requires authentication)
      const { loadRuntimeConfig } = await import('@/lib/runtimeConfig');
      const config = await loadRuntimeConfig();
      const response = await fetch(`${config.apiBaseUrl}/api/user/feedback`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`,
        },
        body: JSON.stringify(feedbackDto),
      });

      if (!response.ok) {
        throw new Error(`Failed to submit feedback: ${response.statusText}`);
      }

      // Track feedback submission
      (window as any).umami?.track('feedback-submitted', {
        foundStatus: foundStatus ?? 'unknown',
        satisfaction,
        searchQuery: searchQuery || '',
        resultsCount: resultsCount ?? 0,
      });

      // Show success notification
      setShowSuccessNotification(true);

      // Reset form
      setFoundStatus(null);
      setSatisfaction(0);
      setSuggestions('');

      // Close modal after 2 seconds
      setTimeout(() => {
        setShowSuccessNotification(false);
        onClose();
      }, 2000);
    } catch (error) {
      console.error('Error submitting feedback:', error);
      showToast('Failed to submit feedback. Please try again.', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const buildDescription = (): string => {
    const parts: string[] = [];

    // Search context
    if (searchQuery) {
      parts.push(`${t('searchQuery')}: "${searchQuery}"`);
      if (resultsCount !== undefined) {
        parts.push(`${t('resultsFoundLabel')}: ${resultsCount}`);
      }
    }

    // Found status
    const foundStatusLabel = foundStatus === 'yes' ? t('yes') : foundStatus === 'no' ? t('no') : t('partially');
    parts.push(`\n${t('foundWhatLookingFor')}: ${foundStatusLabel.toUpperCase()}`);

    // Satisfaction rating
    const satisfactionLabels = [
      t('satisfactionVeryDissatisfied'),
      t('satisfactionDissatisfied'),
      t('satisfactionNeutral'),
      t('satisfactionSatisfied'),
      t('satisfactionVerySatisfied')
    ];
    parts.push(`${t('satisfactionLabel')}: ${satisfaction}/5 (${satisfactionLabels[satisfaction - 1]})`);

    // User suggestions
    if (suggestions.trim()) {
      parts.push(`\n${t('userComments')}:\n${suggestions.trim()}`);
    }

    return parts.join('\n');
  };

  const handleClose = () => {
    if (!isSubmitting) {
      setFoundStatus(null);
      setSatisfaction(0);
      setSuggestions('');
      setShowSuccessNotification(false);
      onClose();
    }
  };

  return (
    <>
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-black bg-opacity-50 z-[9998] transition-opacity"
        onClick={handleClose}
      />

      {/* Modal */}
      <div className="fixed inset-0 flex items-center justify-center z-[9999] p-4 pointer-events-none">
        <div 
          className="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-hidden flex flex-col pointer-events-auto"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="bg-gradient-to-r from-primary-600 to-primary-800 text-white p-6 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
              </svg>
              <h2 className="text-xl font-bold">{t('title')}</h2>
            </div>
            <button
              onClick={handleClose}
              disabled={isSubmitting}
              className="text-white hover:bg-primary-700 rounded-lg p-2 transition-colors disabled:opacity-50"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-6">
            {!isAuthenticated ? (
              <div className="flex flex-col items-center justify-center py-12 gap-4 text-center">
                <div className="w-16 h-16 bg-primary-50 rounded-full flex items-center justify-center">
                  <svg className="w-8 h-8 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                </div>
                <div>
                  <h3 className="text-lg font-bold text-gray-900 mb-1">{t('loginRequired')}</h3>
                  <p className="text-sm text-gray-600">{t('loginRequiredDescription')}</p>
                </div>
                <button
                  type="button"
                  onClick={login}
                  className="px-6 py-2.5 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors font-medium"
                >
                  {t('loginToFeedback')}
                </button>
              </div>
            ) : showSuccessNotification ? (
              <div className="flex flex-col items-center justify-center py-12">
                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-4">
                  <svg className="w-10 h-10 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">{t('successTitle')}</h3>
                <p className="text-gray-600 text-center">{t('successMessage')}</p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Search Context */}
                {searchQuery && (
                  <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                    <p className="text-sm text-gray-600 mb-1">{t('searchedFor')}</p>
                    <p className="font-semibold text-gray-900">&quot;{searchQuery}&quot;</p>
                    {resultsCount !== undefined && (
                      <p className="text-sm text-gray-700 mt-1">
                        {resultsCount} {t('resultsFound')}
                      </p>
                    )}
                  </div>
                )}

                {/* Question 1: Found what you were looking for? */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-3">
                    {t('foundQuestion')} <span className="text-red-500">*</span>
                  </label>
                  <div className="grid grid-cols-3 gap-3">
                    <button
                      type="button"
                      onClick={() => setFoundStatus('yes')}
                      className={`p-4 rounded-lg border-2 transition-all ${
                        foundStatus === 'yes'
                          ? 'border-green-500 bg-green-50 text-green-700'
                          : 'border-gray-200 hover:border-green-300 text-gray-700'
                      }`}
                    >
                      <div className="flex flex-col items-center gap-2">
                        <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                        <span className="font-medium">{t('yes')}</span>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setFoundStatus('partially')}
                      className={`p-4 rounded-lg border-2 transition-all ${
                        foundStatus === 'partially'
                          ? 'border-yellow-500 bg-yellow-50 text-yellow-700'
                          : 'border-gray-200 hover:border-yellow-300 text-gray-700'
                      }`}
                    >
                      <div className="flex flex-col items-center gap-2">
                        <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        <span className="font-medium">{t('partially')}</span>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setFoundStatus('no')}
                      className={`p-4 rounded-lg border-2 transition-all ${
                        foundStatus === 'no'
                          ? 'border-red-500 bg-red-50 text-red-700'
                          : 'border-gray-200 hover:border-red-300 text-gray-700'
                      }`}
                    >
                      <div className="flex flex-col items-center gap-2">
                        <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                        </svg>
                        <span className="font-medium">{t('no')}</span>
                      </div>
                    </button>
                  </div>
                </div>

                {/* Question 2: Satisfaction Scale */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-3">
                    {t('satisfactionQuestion')} <span className="text-red-500">*</span>
                  </label>
                  <div className="flex items-center justify-between gap-2">
                    {[1, 2, 3, 4, 5].map((rating) => (
                      <button
                        key={rating}
                        type="button"
                        onClick={() => setSatisfaction(rating)}
                        className={`flex-1 p-4 rounded-lg border-2 transition-all ${
                          satisfaction === rating
                            ? 'border-primary-500 bg-primary-50'
                            : 'border-gray-200 hover:border-primary-300'
                        }`}
                      >
                        <div className="flex flex-col items-center gap-2">
                          <span className="text-2xl">
                            {rating === 1 && '😞'}
                            {rating === 2 && '😕'}
                            {rating === 3 && '😐'}
                            {rating === 4 && '🙂'}
                            {rating === 5 && '😄'}
                          </span>
                          <span className={`text-sm font-medium ${
                            satisfaction === rating ? 'text-primary-700' : 'text-gray-600'
                          }`}>
                            {rating}
                          </span>
                        </div>
                      </button>
                    ))}
                  </div>
                  <div className="flex justify-between mt-2 px-1">
                    <span className="text-xs text-gray-700">{t('veryDissatisfied')}</span>
                    <span className="text-xs text-gray-700">{t('verySatisfied')}</span>
                  </div>
                </div>

                {/* Question 3: Suggestions */}
                <div>
                  <label htmlFor="suggestions" className="block text-sm font-semibold text-gray-700 mb-2">
                    {t('suggestionsQuestion')} <span className="text-gray-400">({t('optional')})</span>
                  </label>
                  <textarea
                    id="suggestions"
                    value={suggestions}
                    onChange={(e) => setSuggestions(e.target.value)}
                    rows={4}
                    maxLength={500}
                    placeholder={t('suggestionsPlaceholder')}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-transparent resize-none"
                  />
                  <p className="text-xs text-gray-700 mt-1 text-right">
                    {suggestions.length}/500
                  </p>
                </div>
              </form>
            )}
          </div>

          {/* Footer */}
          {isAuthenticated && !showSuccessNotification && (
            <div className="p-6 border-t border-gray-200 bg-gray-50 flex items-center justify-between gap-4">
              <button
                type="button"
                onClick={handleClose}
                disabled={isSubmitting}
                className="px-6 py-2 text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors font-medium disabled:opacity-50"
              >
                {t('cancel')}
              </button>
              <button
                type="submit"
                onClick={handleSubmit}
                disabled={!foundStatus || satisfaction === 0 || isSubmitting}
                className="px-6 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {isSubmitting ? (
                  <>
                    <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    <span>{t('submitting')}</span>
                  </>
                ) : (
                  <span>{t('submit')}</span>
                )}
              </button>
            </div>
          )}
        </div>
      </div>
      <Toast toast={toast} onClose={hideToast} />
    </>
  );
};

