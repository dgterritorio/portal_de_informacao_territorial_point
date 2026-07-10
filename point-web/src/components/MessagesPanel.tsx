import React from 'react';
import { MessageContent } from '@/components/MessageContent';
import Link from 'next/link';
import type { Message } from '@/types/perfil';

interface Props {
  messages: Message[];
  loadingMessages: boolean;
  selectedMessage: Message | null;
  onMessageClick: (msg: Message) => void;
  onMarkAllRead: () => void;
  t: (key: string) => string;
  tMsg: (key: string) => string;
}

function MessageTypeIcon({ type }: { type: string }) {
  if (type === 'SYSTEM') {
    return (
      <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
        <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
      </svg>
    );
  }
  return (
    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
      <path d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" />
    </svg>
  );
}

export function MessagesPanel({ messages, loadingMessages, selectedMessage, onMessageClick, onMarkAllRead, t, tMsg }: Props) {
  const unreadCount = messages.filter(m => !m.isRead).length;

  return (
    <div className="bg-white rounded-lg border border-gray-200 divide-y divide-gray-100 h-full">
      {/* Header */}
      <div className="px-5 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h2 className="font-sans text-xs font-semibold uppercase tracking-wider text-gray-600">{t('recentMessages')}</h2>
          {unreadCount > 0 && (
            <span className="px-1.5 py-0.5 bg-accent-blue text-white text-xs font-bold rounded-full leading-none">
              {unreadCount}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {unreadCount > 0 && (
            <button onClick={onMarkAllRead} className="text-xs text-gray-500 hover:text-primary-600 transition-colors">
              {tMsg('markAllRead')}
            </button>
          )}
          <Link href="/mensagens" className="text-xs font-semibold text-accent-blue hover:underline">
            {t('viewAllMessages')} →
          </Link>
        </div>
      </div>

      {/* Body */}
      <div className="flex flex-1 min-h-0" style={{ minHeight: 280 }}>
        {loadingMessages ? (
          <div className="flex-1 flex items-center justify-center py-10">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-accent-blue" />
          </div>
        ) : messages.length === 0 ? (
          <div className="flex-1 flex flex-col items-center justify-center py-10 text-gray-400">
            <svg className="w-10 h-10 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
            </svg>
            <p className="text-sm text-gray-600">{tMsg('noMessages')}</p>
          </div>
        ) : (
          <>
            {/* Message list */}
            <div className="w-5/12 border-r border-gray-100 overflow-y-auto divide-y divide-gray-100">
              {messages.slice(0, 6).map(message => (
                <button
                  key={message.id}
                  onClick={() => onMessageClick(message)}
                  className={`w-full text-left px-4 py-3 hover:bg-gray-50 transition-colors ${selectedMessage?.id === message.id ? 'bg-primary-50 border-l-2 border-accent-blue' : 'border-l-2 border-transparent'} ${!message.isRead ? 'bg-blue-50/50' : ''}`}
                >
                  <div className="flex items-start gap-2">
                    <div className={`mt-0.5 flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center ${message.messageType === 'SYSTEM' ? 'bg-primary-600 text-white' : 'bg-gray-100 text-gray-700'}`}>
                      <MessageTypeIcon type={message.messageType} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 mb-0.5">
                        <p className="text-xs font-semibold text-gray-800 truncate">{message.senderName}</p>
                        {!message.isRead && <span className="flex-shrink-0 w-1.5 h-1.5 bg-accent-blue rounded-full" />}
                      </div>
                      <p className="text-xs text-gray-600 truncate">{message.subject}</p>
                      <p className="text-xs text-gray-600 mt-0.5">{new Date(message.createdAt).toLocaleDateString()}</p>
                    </div>
                  </div>
                </button>
              ))}
            </div>

            {/* Message detail */}
            <div className="w-7/12 px-5 py-4 overflow-y-auto">
              {selectedMessage ? (
                <>
                  <h3 className="font-sans text-sm font-semibold text-gray-900 leading-snug mb-1">{selectedMessage.subject}</h3>
                  <p className="text-xs text-gray-600 mb-3">{selectedMessage.senderName} · {new Date(selectedMessage.createdAt).toLocaleString()}</p>
                  <MessageContent content={selectedMessage.content} className="overflow-y-auto max-h-48" />
                  {selectedMessage.linkUrl && (
                    <a href={selectedMessage.linkUrl} target="_blank" rel="noopener noreferrer"
                      className="mt-3 inline-flex items-center gap-1 text-xs text-accent-blue hover:underline font-semibold">
                      {tMsg('viewLink')}
                      <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                      </svg>
                    </a>
                  )}
                </>
              ) : (
                <div className="flex items-center justify-center h-full text-gray-300">
                  <p className="text-sm">{tMsg('selectMessage')}</p>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

