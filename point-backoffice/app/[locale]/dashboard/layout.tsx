'use client';

import { useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useTranslations, useLocale } from 'next-intl';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import LanguageSwitcher from '@/components/LanguageSwitcher';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const t = useTranslations('nav');
  const tAuth = useTranslations('auth');
  const tCommon = useTranslations('common');
  const locale = useLocale();
  const { user, isAuthenticated, isLoading, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  // Returns Tailwind classes for a nav link based on whether it is active.
  const linkCls = (href: string, exact = false) => {
    const active = exact ? pathname === href : pathname === href || pathname.startsWith(href + '/');
    return `flex items-center px-4 py-2.5 rounded-lg transition-colors text-sm ${
      active ? 'bg-indigo-700 text-white font-medium' : 'text-indigo-200 hover:bg-indigo-800 hover:text-white'
    }`;
  };

  // Returns classes for a sub-item link (indented, smaller).
  const subLinkCls = (href: string) => {
    const active = pathname === href || pathname.startsWith(href + '/');
    return `flex items-center pl-9 pr-4 py-2 rounded-lg transition-colors text-sm ${
      active ? 'bg-indigo-700 text-white font-medium' : 'text-indigo-300 hover:bg-indigo-800 hover:text-white'
    }`;
  };
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push(`/${locale}/login`);
    }
  }, [isAuthenticated, isLoading, locale, router]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
        <p className="mt-4 text-gray-600">{tCommon('loading')}</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-100">
      {/* Sidebar */}
      <div className="fixed inset-y-0 left-0 w-64 bg-indigo-900 text-white">
        <div className="flex flex-col h-full">
          {/* Logo */}
          <div className="flex items-center justify-center h-16 bg-indigo-950">
            <h1 className="text-xl font-bold">PoInT Backoffice</h1>
          </div>

          {/* Navigation */}
          <nav className="flex-1 px-3 py-5 space-y-0.5 overflow-y-auto">

            {/* Dashboard */}
            <Link href={`/${locale}/dashboard`} className={linkCls(`/${locale}/dashboard`, true)}>
              <svg className="w-4 h-4 mr-3 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
              </svg>
              {t('dashboard')}
            </Link>

            {/* Content Management section */}
            <div className="pt-4">
              <p className="px-4 mb-1 text-xs font-semibold text-indigo-400 uppercase tracking-wider flex items-center gap-2">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                </svg>
                {t('cmsManagement')}
              </p>
              <Link href={`/${locale}/dashboard/catalog`} className={subLinkCls(`/${locale}/dashboard/catalog`)}>
                {t('catalogManagement')}
              </Link>
              <Link href={`/${locale}/dashboard/cms`} className={subLinkCls(`/${locale}/dashboard/cms`)}>
                {t('cmsIntegration')}
              </Link>
              <Link href={`/${locale}/dashboard/cms/pages`} className={subLinkCls(`/${locale}/dashboard/cms/pages`)}>
                {t('cmsPages')}
              </Link>
              <Link href={`/${locale}/dashboard/cms/translations`} className={subLinkCls(`/${locale}/dashboard/cms/translations`)}>
                {t('translationsEditor')}
              </Link>
              <Link href={`/${locale}/dashboard/systems`} className={subLinkCls(`/${locale}/dashboard/systems`)}>
                {t('infoSystems')}
              </Link>
            </div>

            {/* Messages section */}
            <div className="pt-2">
              <p className="px-4 mb-1 text-xs font-semibold text-indigo-400 uppercase tracking-wider flex items-center gap-2">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                </svg>
                {t('messages')}
              </p>
              <Link href={`/${locale}/dashboard/messages/send`} className={subLinkCls(`/${locale}/dashboard/messages/send`)}>
                {t('sendMessage')}
              </Link>
              <Link href={`/${locale}/dashboard/messages/broadcast`} className={subLinkCls(`/${locale}/dashboard/messages/broadcast`)}>
                {t('broadcast')}
              </Link>
              <Link href={`/${locale}/dashboard/messages/history`} className={subLinkCls(`/${locale}/dashboard/messages/history`)}>
                {t('history')}
              </Link>
              <Link href={`/${locale}/dashboard/messages/stats`} className={subLinkCls(`/${locale}/dashboard/messages/stats`)}>
                {t('statistics')}
              </Link>
            </div>

            {/* Users */}
            <div className="pt-2">
              <Link href={`/${locale}/dashboard/users`} className={linkCls(`/${locale}/dashboard/users`)}>
                <svg className="w-4 h-4 mr-3 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
                </svg>
                {t('users')}
              </Link>
            </div>

            {/* Feedback */}
            <Link href={`/${locale}/dashboard/feedback`} className={linkCls(`/${locale}/dashboard/feedback`)}>
              <svg className="w-4 h-4 mr-3 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7.5 8.25h9m-9 3H12m-9.75 1.51c0 1.6 1.123 2.994 2.707 3.227 1.129.166 2.27.293 3.423.379.35.026.67.21.865.501L12 21l2.755-4.133a1.14 1.14 0 01.865-.501 48.172 48.172 0 003.423-.379c1.584-.233 2.707-1.626 2.707-3.228V6.741c0-1.602-1.123-2.995-2.707-3.228A48.394 48.394 0 0012 3c-2.392 0-4.744.175-7.043.513C3.373 3.746 2.25 5.14 2.25 6.741v6.018z" />
              </svg>
              {t('feedback')}
            </Link>

            {/* Monitoring section */}
            <div className="pt-4 mt-2 border-t border-indigo-800">
              <p className="px-4 mb-1 text-xs font-semibold text-indigo-400 uppercase tracking-wider">
                {t('monitoring')}
              </p>
              <Link href={`/${locale}/dashboard/grafana`} className={subLinkCls(`/${locale}/dashboard/grafana`)}>
                {t('grafana')}
              </Link>
              <Link href={`/${locale}/dashboard/analytics`} className={subLinkCls(`/${locale}/dashboard/analytics`)}>
                {t('umami')}
              </Link>
              <Link href={`/${locale}/dashboard/crawler`} className={subLinkCls(`/${locale}/dashboard/crawler`)}>
                {t('crawler')}
              </Link>
              <Link href={`/${locale}/dashboard/catalog/rndg`} className={subLinkCls(`/${locale}/dashboard/catalog/rndg`)}>
                {t('rndgPoller')}
              </Link>
            </div>
          </nav>

          {/* User info and logout */}
          <div className="p-4 border-t border-indigo-800 space-y-3">
            <div className="flex items-center">
              <div className="w-10 h-10 rounded-full bg-indigo-700 flex items-center justify-center">
                <span className="text-sm font-semibold">
                  {user?.username?.charAt(0).toUpperCase()}
                </span>
              </div>
              <div className="ml-3">
                <p className="text-sm font-medium">{user?.fullName}</p>
                <p className="text-xs text-indigo-300">{user?.role}</p>
              </div>
            </div>
            <LanguageSwitcher />
            <button
              onClick={logout}
              className="w-full flex items-center justify-center px-4 py-2 bg-indigo-800 hover:bg-indigo-700 rounded-lg transition-colors"
            >
              <svg
                className="w-5 h-5 mr-2"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
                />
              </svg>
              {tAuth('logout')}
            </button>
          </div>
        </div>
      </div>

      {/* Main content */}
      <div className="ml-64">
        {/* Header */}
        <header className="bg-white shadow-sm">
          <div className="px-8 py-4">
            <h2 className="text-2xl font-semibold text-gray-800">
              Portal de Informação Territorial
            </h2>
          </div>
        </header>

        {/* Page content */}
        <main className="p-8">{children}</main>
      </div>
    </div>
  );
}

