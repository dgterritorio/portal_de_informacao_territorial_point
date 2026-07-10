import React from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { GetStaticPropsContext } from 'next';
import { useTranslations } from 'next-intl';
import { AgoraHeader } from '@/components/AgoraHeader';
import { Footer } from '@/components/Footer';
import { getI18nProps } from '@/lib/i18n';

export default function NotFoundPage() {
  const t = useTranslations('errors');

  return (
    <>
      <Head>
        <title>404 - {t('notFound')} | PoInT</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>

      <div className="flex flex-col min-h-screen bg-white">
        <AgoraHeader />

        <main id="main-content" className="flex-grow flex items-center justify-center px-4 py-20">
          <div className="text-center max-w-md">
            <p className="font-heading text-9xl font-black text-primary-600 leading-none select-none">
              404
            </p>
            <div className="mt-1 h-1 w-24 bg-primary-200 mx-auto rounded-full" />
            <h1 className="mt-6 text-2xl font-bold text-gray-900">
              {t('notFound')}
            </h1>
            <p className="mt-3 text-base text-gray-700">
              {t('notFoundMessage')}
            </p>
            <Link
              href="/"
              className="mt-8 inline-flex items-center gap-2 px-6 py-3 bg-primary-600 text-white font-semibold rounded-lg hover:bg-primary-700 transition-colors"
            >
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"
                />
              </svg>
              {t('goHome')}
            </Link>
          </div>
        </main>

        <Footer />
      </div>
    </>
  );
}

export async function getStaticProps(context: GetStaticPropsContext) {
  return getI18nProps(context);
}

