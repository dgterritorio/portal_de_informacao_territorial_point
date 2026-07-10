import React from 'react';
import Head from 'next/head';
import { GetServerSidePropsContext } from 'next';
import { useTranslations } from 'next-intl';
import { AgoraHeader } from '@/components/AgoraHeader';
import { Footer } from '@/components/Footer';
import { DirectionTool } from '@/components/DirectionTool';
import { getI18nProps } from '@/lib/i18n';

export default function CategoriasPage() {
  const t = useTranslations('direction');
  const tHome = useTranslations('home');

  return (
    <>
      <Head>
        <title>{t('allCategories')} | PoInT</title>
        <meta name="description" content={t('mainSubtitle')} />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="/favicon.ico" />
      </Head>

      <div className="flex flex-col min-h-screen bg-white">
        <main id="main-content" className="flex-grow relative mb-8">
          <AgoraHeader />

          {/* Hero Section */}
          <div data-hero-section className="-mt-[100px] relative bg-gray-900 text-white py-32 pb-24 overflow-x-hidden">
            {/* Background banner image */}
            <img
                src="/images/bg/alcochete.webp"
                alt=""
                aria-hidden="true"
                className="absolute inset-0 w-full h-full object-cover object-top pointer-events-none"
            />
            {/* Glass overlay for text readability */}
            <div className="absolute inset-0 bg-black/15 backdrop-blur-sm pointer-events-none" />
            <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="text-center mb-8">
                <h1 className="text-4xl md:text-5xl font-bold mb-4">
                  {tHome('title')}
                </h1>
                <p className="font-heading text-xl md:text-2xl text-gray-200 max-w-3xl mx-auto mb-8">
                  {tHome('subtitle')}
                </p>
              </div>
            </div>
          </div>

          {/* Main Content */}
          <div className="-mt-24 relative z-10 px-4 sm:px-6 lg:px-8">
            <div className="max-w-7xl mx-auto space-y-6">
              <DirectionTool />
            </div>
          </div>
        </main>

        <Footer />
      </div>
    </>
  );
}

export async function getServerSideProps(context: GetServerSidePropsContext) {
  return getI18nProps(context);
}

