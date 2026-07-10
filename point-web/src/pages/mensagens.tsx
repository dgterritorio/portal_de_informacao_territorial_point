import React, { useEffect, useState } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { GetServerSidePropsContext } from 'next';
import { useTranslations } from 'next-intl';
import { AgoraHeader } from '@/components/AgoraHeader';
import { Footer } from '@/components/Footer';
import { useAuth } from '@/contexts/AuthContext';
import { getI18nProps } from '@/lib/i18n';
import { WaveBackground } from '@/components/WaveBackground';
import { useLogo } from '@/contexts/LogoContext';
import { MessageContent } from '@/components/MessageContent';
import { useToast } from '@/hooks/useToast';
import { Toast } from '@/components/Toast';

interface Message {
  id: number;
  senderName: string;
  messageType: 'SYSTEM' | 'ADMIN';
  subject: string;
  content: string;
  isRead: boolean;
  readAt?: string;
  createdAt: string;
  linkUrl?: string;
}

export default function MensagensPage() {
  const t = useTranslations('messages');
  const tCommon = useTranslations('common');
  const router = useRouter();
  const { user, isAuthenticated, isLoading } = useAuth();
  const { setLogoSrc } = useLogo();

  useEffect(() => {
    setLogoSrc('/images/logos/Logo Point Ativo 12@300x.png');
    return () => setLogoSrc(null);
  }, [setLogoSrc]);

  const [messages, setMessages] = useState<Message[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(true);
  const [selectedMessage, setSelectedMessage] = useState<Message | null>(null);
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [deleteSuccessId, setDeleteSuccessId] = useState<number | null>(null);
  
  // Bulk selection state
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const [showConfirmDeleteAll, setShowConfirmDeleteAll] = useState(false);
  const [showConfirmDeleteSelected, setShowConfirmDeleteSelected] = useState(false);
  
  // Toast state
  const { toast, showToast, hideToast } = useToast();

  // Redirect to home if not authenticated
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push('/');
    }
  }, [isAuthenticated, isLoading, router]);

  // Load messages
  useEffect(() => {
    const loadMessages = async () => {
      if (!isAuthenticated) return;

      try {
        const { getToken } = await import('@/lib/keycloak');
        const token = getToken();
        
        if (!token) {
          console.warn('No token available for messages');
          setLoadingMessages(false);
          return;
        }

        const { loadRuntimeConfig } = await import('@/lib/runtimeConfig');
        const config = await loadRuntimeConfig();
        const unreadOnly = filter === 'unread';
        const response = await fetch(
          `${config.apiBaseUrl}/api/user/messages?limit=100&unreadOnly=${unreadOnly}`,
          {
            headers: {
              'Authorization': `Bearer ${token}`,
            },
          }
        );

        if (response.ok) {
          const data = await response.json();
          setMessages(data);
        } else {
          console.error('Failed to load messages:', response.status);
        }
      } catch (error) {
        console.error('Failed to load messages:', error);
      } finally {
        setLoadingMessages(false);
      }
    };

    loadMessages();
  }, [isAuthenticated, filter]);

  // Mark message as read
  const markAsRead = async (messageId: number) => {
    try {
      const { getToken } = await import('@/lib/keycloak');
      const token = getToken();
      if (!token) return;

      const { loadRuntimeConfig } = await import('@/lib/runtimeConfig');
      const config = await loadRuntimeConfig();
      const response = await fetch(`${config.apiBaseUrl}/api/user/messages/${messageId}/read`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        // Update local state
        setMessages(messages.map(msg => 
          msg.id === messageId ? { ...msg, isRead: true, readAt: new Date().toISOString() } : msg
        ));
      }
    } catch (error) {
      console.error('Failed to mark message as read:', error);
    }
  };

  // Handle message click
  const handleMessageClick = (message: Message) => {
    setSelectedMessage(message);
    if (!message.isRead) {
      markAsRead(message.id);
    }
  };

  // Mark all as read
  const markAllAsRead = async () => {
    try {
      const { getToken } = await import('@/lib/keycloak');
      const token = getToken();
      if (!token) return;

      const { loadRuntimeConfig } = await import('@/lib/runtimeConfig');
      const config = await loadRuntimeConfig();
      const response = await fetch(`${config.apiBaseUrl}/api/user/messages/mark-all-read`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        // Update local state
        setMessages(messages.map(msg => ({ ...msg, isRead: true, readAt: new Date().toISOString() })));
      }
    } catch (error) {
      console.error('Failed to mark all as read:', error);
    }
  };

  // Delete a single message
  const deleteMessage = async (messageId: number) => {
    setDeletingId(messageId);
    try {
      const { getToken } = await import('@/lib/keycloak');
      const token = getToken();
      if (!token) return;
      const { loadRuntimeConfig } = await import('@/lib/runtimeConfig');
      const config = await loadRuntimeConfig();
      const response = await fetch(`${config.apiBaseUrl}/api/user/messages/${messageId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` },
      });
      if (response.ok || response.status === 204) {
        setMessages(prev => prev.filter(m => m.id !== messageId));
        if (selectedMessage?.id === messageId) setSelectedMessage(null);
        setDeleteSuccessId(messageId);
        setTimeout(() => setDeleteSuccessId(null), 2000);
      }
    } catch (error) {
      console.error('Failed to delete message:', error);
    } finally {
      setDeletingId(null);
    }
  };

  // Toggle selection mode
  const toggleSelectionMode = () => {
    setSelectionMode(!selectionMode);
    setSelectedIds(new Set());
  };

  // Toggle select all messages
  const toggleSelectAll = () => {
    if (selectedIds.size === messages.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(messages.map(m => m.id)));
    }
  };

  // Toggle individual message selection
  const toggleMessageSelection = (messageId: number) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(messageId)) {
        next.delete(messageId);
      } else {
        next.add(messageId);
      }
      return next;
    });
  };

  // Delete selected messages
  const deleteSelectedMessages = async () => {
    if (selectedIds.size === 0) return;
    setBulkDeleting(true);
    try {
      const { getToken } = await import('@/lib/keycloak');
      const token = getToken();
      if (!token) return;
      const { loadRuntimeConfig } = await import('@/lib/runtimeConfig');
      const config = await loadRuntimeConfig();
      const response = await fetch(`${config.apiBaseUrl}/api/user/messages/batch`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ messageIds: Array.from(selectedIds) }),
      });
      if (response.ok) {
        const data = await response.json();
        const deletedIds = new Set(selectedIds);
        setMessages(prev => prev.filter(m => !deletedIds.has(m.id)));
        if (selectedMessage && deletedIds.has(selectedMessage.id)) {
          setSelectedMessage(null);
        }
        setSelectedIds(new Set());
        setSelectionMode(false);
        showToast(t('deletedCount', { count: data.count }), 'success');
      }
    } catch (error) {
      console.error('Failed to delete selected messages:', error);
    } finally {
      setBulkDeleting(false);
      setShowConfirmDeleteSelected(false);
    }
  };

  // Delete all messages
  const deleteAllMessages = async () => {
    setBulkDeleting(true);
    try {
      const { getToken } = await import('@/lib/keycloak');
      const token = getToken();
      if (!token) return;
      const { loadRuntimeConfig } = await import('@/lib/runtimeConfig');
      const config = await loadRuntimeConfig();
      const response = await fetch(`${config.apiBaseUrl}/api/user/messages/all`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` },
      });
      if (response.ok) {
        const data = await response.json();
        setMessages([]);
        setSelectedMessage(null);
        setSelectedIds(new Set());
        setSelectionMode(false);
        showToast(t('deletedCount', { count: data.count }), 'success');
      }
    } catch (error) {
      console.error('Failed to delete all messages:', error);
    } finally {
      setBulkDeleting(false);
      setShowConfirmDeleteAll(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-primary-600"></div>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return null;
  }

  const getMessageTypeIcon = (type: string) => {
    if (type === 'SYSTEM') {
      return (
        <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
          <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
        </svg>
      );
    }
    return (
      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
        <path d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" />
      </svg>
    );
  };

  return (
    <>
      <Head>
        <title>{t('title')} - PoInT</title>
        <meta name="description" content="Mensagens do utilizador" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="/favicon.ico" />
      </Head>

      <div className="flex flex-col min-h-screen bg-gray-50">
        <AgoraHeader />

        {/* ── Hero Section ──────────────────────────────────────── */}
        <div data-hero-section className="print:hidden -mt-[100px] relative bg-gray-900 text-white pt-[100px] pb-10 min-h-[280px]">
          <img
            src="/images/bg/aveiro.webp"
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover pointer-events-none"
          />
          <div className="absolute inset-0 bg-black/15 backdrop-blur-sm pointer-events-none" />
          <div className="absolute top-0 left-0 right-0 h-[220px] bg-gradient-to-b from-black/70 to-transparent pointer-events-none z-[1]" />
          <div className="absolute bottom-0 left-0 right-0 h-[80px] bg-gradient-to-t from-black/50 to-transparent pointer-events-none z-[1]" />

          <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
            <Link href="/perfil"
              className="inline-flex items-center gap-1.5 text-sm text-gray-300 hover:text-white transition-colors mb-4">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
              {t('backToProfile')}
            </Link>
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-primary-600 flex items-center justify-center text-white text-xl font-bold flex-shrink-0 select-none">
                {(user.name || user.username || '?')[0].toUpperCase()}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-xl font-bold text-white leading-tight">{t('title')}</h1>
                  {messages.filter(m => !m.isRead).length > 0 && (
                    <span className="px-1.5 py-0.5 bg-accent-blue text-white text-xs font-bold rounded-full leading-none">
                      {messages.filter(m => !m.isRead).length}
                    </span>
                  )}
                </div>
                {user.email && <p className="text-sm text-gray-200 mt-0.5">{user.email}</p>}
              </div>
            </div>
          </div>

          {/* Bottom bar: filter tabs + selection mode toggle */}
          <div className="absolute bottom-0 left-0 right-0 z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between pb-[5px]">
            <div className="flex gap-0">
              <button onClick={() => setFilter('all')}
                className={`flex items-center gap-1.5 px-5 py-2.5 text-sm font-semibold border-b-2 transition-colors -mb-px ${
                  filter === 'all'
                    ? 'border-primary-300 text-white'
                    : 'border-transparent text-gray-300 hover:text-white hover:border-white/30'
                }`}>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
                </svg>
                {t('all')}
              </button>
              <button onClick={() => setFilter('unread')}
                className={`flex items-center gap-1.5 px-5 py-2.5 text-sm font-semibold border-b-2 transition-colors -mb-px ${
                  filter === 'unread'
                    ? 'border-primary-300 text-white'
                    : 'border-transparent text-gray-300 hover:text-white hover:border-white/30'
                }`}>
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
                {t('unread')}
              </button>
            </div>
            {messages.length > 0 && (
              <button
                onClick={toggleSelectionMode}
                className={`flex items-center gap-1.5 px-5 py-2.5 text-sm font-semibold border-b-2 transition-colors -mb-px ${
                  selectionMode
                    ? 'border-primary-300 text-white'
                    : 'border-transparent text-gray-300 hover:text-white hover:border-white/30'
                }`}
              >
                {selectionMode ? (
                  <>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                    {t('deselectAll')}
                  </>
                ) : (
                  <>
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
                    </svg>
                    {t('selectMessages')}
                  </>
                )}
              </button>
            )}
          </div>
        </div>

        <main id="main-content" className="flex-grow relative z-0">
          <WaveBackground bgColor="#f8fafc" />
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">

            {/* Selection mode toolbar */}
            {selectionMode && (
              <div className="flex items-center justify-between mb-3 p-3 bg-primary-50 border border-primary-200 rounded-lg">
                <div className="flex items-center gap-3">
                  <button
                    onClick={toggleSelectAll}
                    className="text-xs font-semibold text-primary-700 hover:text-primary-800 transition-colors"
                  >
                    {selectedIds.size === messages.length ? t('deselectAll') : t('selectAll')}
                  </button>
                  <span className="text-xs text-gray-600">
                    {selectedIds.size > 0 && `(${selectedIds.size} selected)`}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setShowConfirmDeleteSelected(true)}
                    disabled={selectedIds.size === 0 || bulkDeleting}
                    className="px-3 py-1.5 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-md transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {bulkDeleting ? (
                      <span className="flex items-center gap-1">
                        <div className="w-3 h-3 animate-spin rounded-full border-2 border-white border-t-transparent" />
                        {t('deleteSelected')}
                      </span>
                    ) : (
                      t('deleteSelected')
                    )}
                  </button>
                  <button
                    onClick={() => setShowConfirmDeleteAll(true)}
                    disabled={bulkDeleting}
                    className="px-3 py-1.5 text-xs font-semibold text-red-600 bg-white hover:bg-red-50 border border-red-300 rounded-md transition-colors"
                  >
                    {t('deleteAll')}
                  </button>
                </div>
              </div>
            )}

            {/* Mark all read — only shown when there are unread and not in selection mode */}
            {!selectionMode && messages.some(m => !m.isRead) && (
              <div className="flex justify-end mb-3">
                <button onClick={markAllAsRead}
                  className="text-xs font-semibold text-gray-600 hover:text-primary-600 transition-colors">
                  {t('markAllRead')}
                </button>
              </div>
            )}

            {/* Confirmation dialogs */}
            {showConfirmDeleteAll && (
              <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                <div className="bg-white rounded-lg p-6 max-w-md mx-4 shadow-xl">
                  <h3 className="text-lg font-bold text-gray-900 mb-2">{t('deleteAll')}</h3>
                  <p className="text-sm text-gray-600 mb-4">{t('confirmDeleteAll')}</p>
                  <div className="flex justify-end gap-2">
                    <button
                      onClick={() => setShowConfirmDeleteAll(false)}
                      className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-md transition-colors"
                    >
                      {tCommon('cancel')}
                    </button>
                    <button
                      onClick={deleteAllMessages}
                      disabled={bulkDeleting}
                      className="px-4 py-2 text-sm font-medium text-white bg-red-600 hover:bg-red-700 rounded-md transition-colors"
                    >
                      {t('deleteAll')}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {showConfirmDeleteSelected && (
              <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                <div className="bg-white rounded-lg p-6 max-w-md mx-4 shadow-xl">
                  <h3 className="text-lg font-bold text-gray-900 mb-2">{t('deleteSelected')}</h3>
                  <p className="text-sm text-gray-600 mb-4">
                    {t('confirmDeleteSelected', { count: selectedIds.size })}
                  </p>
                  <div className="flex justify-end gap-2">
                    <button
                      onClick={() => setShowConfirmDeleteSelected(false)}
                      className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-md transition-colors"
                    >
                      {tCommon('cancel')}
                    </button>
                    <button
                      onClick={deleteSelectedMessages}
                      disabled={bulkDeleting}
                      className="px-4 py-2 text-sm font-medium text-white bg-red-600 hover:bg-red-700 rounded-md transition-colors"
                    >
                      {t('deleteSelected')}
                    </button>
                  </div>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4" style={{ minHeight: 560 }}>

              {/* ── Message List ─────────────────────────────────────────── */}
              <div className="lg:col-span-1">
                <div className="bg-white rounded-lg border border-gray-200 overflow-hidden h-full">
                  {/* List header */}
                  <div className="px-4 py-3 border-b border-gray-100">
                    <h2 className="font-sans text-xs font-semibold uppercase tracking-wider text-gray-600">
                      {filter === 'unread' ? t('unread') : t('all')}
                      {!loadingMessages && <span className="ml-1 font-normal">({messages.length})</span>}
                    </h2>
                  </div>

                  {loadingMessages ? (
                    <div className="flex items-center justify-center py-16">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-accent-blue" />
                    </div>
                  ) : messages.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-16 text-gray-400">
                      <svg className="w-10 h-10 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
                      </svg>
                      <p className="text-sm text-gray-600">{t('noMessages')}</p>
                    </div>
                  ) : (
                    <div className="divide-y divide-gray-100 overflow-y-auto" style={{ maxHeight: 520 }}>
                      {messages.map((message) => (
                        <div key={message.id}
                          className={`group relative flex items-start gap-3 px-4 py-3 ${selectionMode ? 'cursor-default' : 'cursor-pointer'} hover:bg-gray-50 transition-colors border-l-2 ${
                            selectedMessage?.id === message.id ? 'bg-primary-50 border-accent-blue' : 'border-transparent'
                          } ${!message.isRead ? 'bg-blue-50/40' : ''} ${selectedIds.has(message.id) ? 'bg-primary-50/50' : ''}`}
                          onClick={() => selectionMode ? toggleMessageSelection(message.id) : handleMessageClick(message)}>
                          {/* Checkbox for selection mode */}
                          {selectionMode && (
                            <div className="flex-shrink-0 mt-1">
                              <input
                                type="checkbox"
                                checked={selectedIds.has(message.id)}
                                onChange={() => toggleMessageSelection(message.id)}
                                onClick={(e) => e.stopPropagation()}
                                className="w-4 h-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                              />
                            </div>
                          )}
                          {/* Type icon */}
                          <div className={`mt-0.5 flex-shrink-0 w-7 h-7 rounded-full flex items-center justify-center ${
                            message.messageType === 'SYSTEM' ? 'bg-primary-600 text-white' : 'bg-gray-100 text-gray-700'
                          }`}>
                            {getMessageTypeIcon(message.messageType)}
                          </div>
                          {/* Text */}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-1.5 mb-0.5">
                              <p className="text-xs font-semibold text-gray-800 truncate">{message.senderName}</p>
                              {!message.isRead && <span className="flex-shrink-0 w-1.5 h-1.5 bg-accent-blue rounded-full" />}
                            </div>
                            <p className="text-xs text-gray-600 truncate">{message.subject}</p>
                            <p className="text-xs text-gray-600 mt-0.5">{new Date(message.createdAt).toLocaleDateString()}</p>
                          </div>
                          {/* Delete — visible on hover when not in selection mode */}
                          {!selectionMode && (
                            <button
                              onClick={(e) => { e.stopPropagation(); deleteMessage(message.id); }}
                              disabled={deletingId === message.id}
                              className="opacity-0 group-hover:opacity-100 flex-shrink-0 p-1 text-gray-300 hover:text-red-500 transition-all rounded"
                              title={t('deleteMessage')}
                            >
                              {deletingId === message.id ? (
                                <div className="w-4 h-4 animate-spin rounded-full border-2 border-gray-300 border-t-transparent" />
                              ) : (
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                </svg>
                              )}
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* ── Message Detail ────────────────────────────────────────── */}
              <div className="lg:col-span-2">
                <div className="bg-white rounded-lg border border-gray-200 h-full flex flex-col">
                  {selectedMessage ? (
                    <>
                      {/* Detail header */}
                      <div className="px-6 py-4 border-b border-gray-100">
                        <div className="flex items-start justify-between gap-4 mb-2">
                          <h2 className="text-base font-bold text-gray-900 leading-snug">{selectedMessage.subject}</h2>
                          <div className="flex items-center gap-2 flex-shrink-0">

                            <button
                              onClick={() => deleteMessage(selectedMessage.id)}
                              disabled={deletingId === selectedMessage.id}
                              className="flex items-center gap-1 text-xs text-gray-600 hover:text-red-500 transition-colors rounded px-2 py-1 hover:bg-red-50"
                              title={t('deleteMessage')}
                            >
                              {deletingId === selectedMessage.id ? (
                                <div className="w-3.5 h-3.5 animate-spin rounded-full border-2 border-gray-300 border-t-transparent" />
                              ) : (
                                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                </svg>
                              )}
                              {t('deleteMessage')}
                            </button>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 text-xs text-gray-600">
                          <div className={`w-5 h-5 rounded-full flex items-center justify-center flex-shrink-0 ${
                            selectedMessage.messageType === 'SYSTEM' ? 'bg-primary-600 text-white' : 'bg-gray-100 text-gray-700'
                          }`}>
                            {getMessageTypeIcon(selectedMessage.messageType)}
                          </div>
                          <span className="font-medium text-gray-600">{selectedMessage.senderName}</span>
                          <span>·</span>
                          <span>{new Date(selectedMessage.createdAt).toLocaleString()}</span>
                        </div>
                      </div>

                      {/* Body */}
                      <div className="px-6 py-5 flex-1 overflow-y-auto">
                        <MessageContent content={selectedMessage.content} />

                        {selectedMessage.linkUrl && (
                          <div className="mt-6 pt-5 border-t border-gray-100">
                            <a href={selectedMessage.linkUrl} target="_blank" rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent-blue hover:underline">
                              {t('viewLink')}
                              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                              </svg>
                            </a>
                          </div>
                        )}
                      </div>
                    </>
                  ) : (
                    <div className="flex-1 flex flex-col items-center justify-center text-gray-300 py-16">
                      <svg className="w-12 h-12 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                      </svg>
                      <p className="text-sm text-gray-600">{t('selectMessage')}</p>
                    </div>
                  )}
                </div>
              </div>

            </div>
          </div>
        </main>

        <Footer />
      </div>
      <Toast toast={toast} onClose={hideToast} />
    </>
  );
}

export async function getServerSideProps(context: GetServerSidePropsContext) {
  return await getI18nProps(context);
}

