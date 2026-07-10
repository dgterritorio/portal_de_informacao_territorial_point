import React from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { GetServerSidePropsContext } from 'next';
import { useTranslations } from 'next-intl';
import { AgoraHeader } from '@/components/AgoraHeader';
import { Footer } from '@/components/Footer';
import { UserInfoCard } from '@/components/UserInfoCard';
import { MessagesPanel } from '@/components/MessagesPanel';
import { KeycloakAccountSection } from '@/components/KeycloakAccountSection';
import { usePerfilData } from '@/hooks/usePerfilData';
import { getI18nProps } from '@/lib/i18n';
import { WaveBackground } from '@/components/WaveBackground';
import { useLogo } from '@/contexts/LogoContext';

export default function PerfilPage() {
  const t = useTranslations('auth');
  const tMsg = useTranslations('messages');
  const { setLogoSrc } = useLogo();

  React.useEffect(() => {
    setLogoSrc('/images/logos/Logo Point Ativo 12@300x.png');
    return () => setLogoSrc(null);
  }, [setLogoSrc]);

  const {
    user, isAuthenticated, isLoading,
    userProfile, loadingProfile, savingLanguage, handleLanguageChange,
    messages, loadingMessages, selectedMessage, handleMessageClick, markAllAsRead,
  } = usePerfilData();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-primary-600" />
      </div>
    );
  }

  if (!isAuthenticated || !user) return null;

  return (
    <>
      <Head>
        <title>{t('myProfile')} - PoInT</title>
        <meta name="description" content="Perfil do utilizador" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="/favicon.ico" />
      </Head>

      <div className="flex flex-col bg-white">
        <AgoraHeader />

        {/* ── Hero Section ──────────────────────────────────────── */}
        <div data-hero-section className="print:hidden -mt-[100px] relative bg-gray-900 text-white pt-[100px] pb-10 min-h-[300px]">
          <img
            src="/images/bg/aveiro.webp"
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover pointer-events-none"
          />
          <div className="absolute inset-0 bg-black/15 backdrop-blur-sm pointer-events-none" />
          <div className="absolute top-0 left-0 right-0 h-[220px] bg-gradient-to-b from-black/70 to-transparent pointer-events-none z-[1]" />

          <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex items-center gap-4">
            <div className="w-12 h-12 rounded-full bg-primary-600 flex items-center justify-center text-white text-xl font-bold flex-shrink-0 select-none">
              {(user.name || user.username || '?')[0].toUpperCase()}
            </div>
            <div>
              <h1 className="text-xl font-bold text-white leading-tight">{user.name || user.username}</h1>
              {user.email && <p className="text-sm text-gray-200 mt-0.5">{user.email}</p>}
            </div>
          </div>

          {/* Sub-navigation tabs */}
          <div className="absolute bottom-0 left-0 right-0 z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex gap-0 pb-[5px]">
            <Link href="/perfil"
              className="px-5 py-2.5 text-sm font-semibold border-b-2 border-primary-300 text-white -mb-px flex items-center gap-1.5">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
              {t('tabPerfil')}
            </Link>
            <Link href="/marcadores"
              className="px-5 py-2.5 text-sm font-medium border-b-2 border-transparent text-gray-200 hover:text-white hover:border-white/30 transition-colors -mb-px flex items-center gap-1.5">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
              </svg>
              {t('tabMarcadores')}
            </Link>
          </div>
        </div>

        <main id="main-content" className="flex-grow bg-gray-50 relative z-0">
          <WaveBackground />
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

            {/* Top grid: user info (1/3) + messages (2/3) */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
              <div className="lg:col-span-1">
                <UserInfoCard
                  user={user}
                  userProfile={userProfile}
                  loadingProfile={loadingProfile}
                  savingLanguage={savingLanguage}
                  onLanguageChange={handleLanguageChange}
                  t={t as (key: string) => string}
                />
              </div>
              <div className="lg:col-span-2">
                <MessagesPanel
                  messages={messages}
                  loadingMessages={loadingMessages}
                  selectedMessage={selectedMessage}
                  onMessageClick={handleMessageClick}
                  onMarkAllRead={markAllAsRead}
                  t={t as (key: string) => string}
                  tMsg={tMsg as (key: string) => string}
                />
              </div>
            </div>

            {/*<KeycloakAccountSection*/}
            {/*  t={t as (key: string) => string}*/}
            {/*/>*/}

          </div>
        </main>

        <Footer />
      </div>
    </>
  );
}

export async function getServerSideProps(context: GetServerSidePropsContext) {
  return await getI18nProps(context);
}
