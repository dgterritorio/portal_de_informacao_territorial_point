import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useAuth } from '@/contexts/AuthContext';

interface MessageNotificationProps {
  className?: string;
  variant?: 'light' | 'dark';
}

export const MessageNotification: React.FC<MessageNotificationProps> = ({ className = '', variant = 'light' }) => {
  const { isAuthenticated, getToken } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  // Fetch unread message count
  useEffect(() => {
    const fetchUnreadCount = async () => {
      if (!isAuthenticated) {
        setUnreadCount(0);
        return;
      }

      try {
        setIsLoading(true);
        const token = getToken();
        if (!token) return;

        const { loadRuntimeConfig } = await import('@/lib/runtimeConfig');
        const config = await loadRuntimeConfig();
        const response = await fetch(`${config.apiBaseUrl}/api/user/messages/unread-count`, {
          headers: {
            'Authorization': `Bearer ${token}`,
          },
        });

        if (response.ok) {
          const data = await response.json();
          setUnreadCount(data.count || 0);
        }
      } catch (error) {
        console.error('Failed to fetch unread message count:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchUnreadCount();

    // Poll for new messages every 60 seconds
    const interval = setInterval(fetchUnreadCount, 60000);

    return () => clearInterval(interval);
  }, [isAuthenticated, getToken]);

  if (!isAuthenticated) {
    return null;
  }

  const isDark = variant === 'dark';

  return (
    <Link
      href="/mensagens"
      className={`relative inline-flex items-center justify-center p-1.5 rounded-lg transition-colors ${isDark ? 'hover:bg-primary-700' : 'hover:bg-gray-100'} ${className}`}
      title="Mensagens"
    >
      {/* Bell Icon */}
      <svg
        className={`w-4 h-4 ${isDark ? 'text-primary-200 hover:text-white' : 'text-gray-700'}`}
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
        />
      </svg>

      {/* Unread Badge */}
      {unreadCount > 0 && (
        <span className="absolute top-0 right-0 inline-flex items-center justify-center px-2 py-1 text-xs font-bold leading-none text-white transform translate-x-1/2 -translate-y-1/2 bg-red-600 rounded-full min-w-[20px]">
          {unreadCount > 99 ? '99+' : unreadCount}
        </span>
      )}

      {/* Loading Indicator */}
      {isLoading && (
        <span className="absolute top-0 right-0 inline-flex items-center justify-center w-3 h-3 transform translate-x-1/2 -translate-y-1/2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary-400 opacity-75"></span>
          <span className="relative inline-flex rounded-full h-2 w-2 bg-primary-500"></span>
        </span>
      )}
    </Link>
  );
};

