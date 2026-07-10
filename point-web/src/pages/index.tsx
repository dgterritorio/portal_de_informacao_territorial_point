import React, { useState, useEffect } from 'react';
import Head from 'next/head';
import Image from 'next/image';
import { GetServerSidePropsContext } from 'next';
import { useTranslations } from 'next-intl';
import { AgoraHeader } from '@/components/AgoraHeader';
import { Footer } from '@/components/Footer';
import { DirectionTool } from '@/components/DirectionTool';
import { FeedbackModal } from '@/components/FeedbackModal';
import { NewsWidget } from '@/components/NewsWidget';
import { ObservatorioStats } from '@/components/ObservatorioStats';
import { getI18nProps } from '@/lib/i18n';
import { useLogo } from '@/contexts/LogoContext';
import { WaveBackground } from '@/components/WaveBackground';

export default function Home() {
  const t = useTranslations('home');
  const tSearch = useTranslations('search');
  const [hasSearched, setHasSearched] = useState(false);
  const [feedbackModalOpen, setFeedbackModalOpen] = useState(false);
  const { setLogoSrc } = useLogo();

  useEffect(() => {
    setLogoSrc('/images/logos/Logo Point Ativo 12@300x.png');
    return () => setLogoSrc(null);
  }, [setLogoSrc]);

  return (
    <>
      <Head>
        <title>Bem-vindo à DGT | Direção-Geral do Território</title>
        <meta name="description" content="Portal de direcionamento para sistemas e plataformas da DGT" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="/favicon.ico" />
      </Head>

      <div className="flex flex-col min-h-screen bg-white">
        <main id="main-content" className="flex-grow relative z-0">
          <WaveBackground bgColor="#ffffff" />
          {/* Header */}
          <AgoraHeader />

          {/* Hero background — fixed to viewport so it never resizes when filter/content grows */}
          <div className="fixed inset-x-0 top-0 h-screen overflow-hidden pointer-events-none z-[-1]" aria-hidden="true">
            <img
              src="/images/bg/alcochete.webp"
              alt=""
              className="absolute inset-0 w-full h-full object-cover object-top"
            />
            {/* Darken filter */}
            <div className="absolute inset-0 bg-black/30" />
            {/* Top gradient — darkens the navbar overlap area and fades to transparent */}
            <div className="absolute top-0 left-0 right-0 h-[220px] bg-gradient-to-b from-black/70 to-transparent" />
          </div>

          {/* Hero + search + filter + results */}
          <div data-hero-section className="-mt-[100px] relative z-10 overflow-x-hidden pb-24">

            {/* Hero text */}
            <div className="relative text-white pt-[130px] pb-10">
              {/* Subtitle — centered */}
              <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-10">
                <div className="text-center">
                  <h1 className="text-xl md:text-3xl text-white max-w-3xl mx-auto drop-shadow-[0_1px_4px_rgba(0,0,0,0.6)]">
                    {t('subtitle')}
                  </h1>
                  <p className="mt-[10px] text-base md:text-lg text-white max-w-3xl mx-auto drop-shadow-[0_1px_6px_rgba(0,0,0,0.8)]">
                    {t('tagline')}
                  </p>
                </div>
              </div>
            </div>

            {/* Main Content */}
            <div className="relative z-20 px-4 sm:px-6 lg:px-8">
              <div className="max-w-7xl mx-auto">
                <DirectionTool onSearch={() => setHasSearched(true)} />
              </div>
            </div>
          </div>

          {/* News Section */}
          <div className="relative z-10 bg-white">
            <NewsWidget />
          </div>

          <div className="relative z-10 bg-white">
            <ObservatorioStats />
          </div>
        </main>

        {/* Footer */}
        <Footer />
      </div>

      {/* Floating Feedback Button — shown after at least one search */}
      {hasSearched && (
        <button
          onClick={() => setFeedbackModalOpen(true)}
          className="fixed bottom-32 right-8 z-[9997] flex items-center gap-2 px-6 py-3 bg-white text-primary-600 rounded-lg shadow-xl border-2 border-primary-600/20 hover:bg-primary-50 hover:shadow-2xl transition-all duration-300 group font-bold uppercase text-sm"
          title={tSearch('giveFeedback')}
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
          </svg>
          <span className="hidden sm:inline">{tSearch('giveFeedback')}</span>
        </button>
      )}

      {/* Feedback Modal */}
      <FeedbackModal
        isOpen={feedbackModalOpen}
        onClose={() => setFeedbackModalOpen(false)}
      />
    </>
  );
}

export async function getServerSideProps(context: GetServerSidePropsContext) {
  return getI18nProps(context);
}

