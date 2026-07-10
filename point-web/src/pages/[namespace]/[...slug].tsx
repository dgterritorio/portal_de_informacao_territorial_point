import React from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { GetServerSidePropsContext } from 'next';
import { useTranslations } from 'next-intl';
import { AgoraHeader } from '@/components/AgoraHeader';
import { Footer } from '@/components/Footer';
import { PageHero } from '@/components/PageHero';
import { CmsSlotRenderer } from '@/components/CmsSlotRenderer';
import { useCmsPageBySlug } from '@/hooks/useCmsPageBySlug';
import { getI18nProps } from '@/lib/i18n';
import { WaveBackground } from '@/components/WaveBackground';

const SITE_TITLE_SUFFIX = ' | PoInT';
const DEFAULT_LOCALE = 'pt';

export default function NamespaceSlugPage() {
  const router = useRouter();
  const namespace = router.query.namespace as string | undefined;
  const slugParts = router.query.slug as string[] | undefined;
  const slug = namespace ? `${namespace}/${slugParts ? slugParts.join('/') : ''}` : null;
  const lang = router.locale ?? DEFAULT_LOCALE;

  const tErrors = useTranslations('errors');
  const tCommon = useTranslations('common');
  const { page, isLoading, notFound } = useCmsPageBySlug(slug);

  if (isLoading) {
    return (
      <>
        <AgoraHeader />
        <main id="main-content" className="flex-grow flex items-center justify-center py-20">
          <div className="animate-pulse text-gray-400 text-sm">{tCommon('loading')}</div>
        </main>
        <Footer />
      </>
    );
  }

  if (notFound || (!isLoading && !page)) {
    return (
      <>
        <Head>
          <title>{tErrors('notFound')}{SITE_TITLE_SUFFIX}</title>
        </Head>
        <div className="flex flex-col min-h-screen bg-white">
          <AgoraHeader />
          <main id="main-content" className="flex-grow flex flex-col items-center justify-center py-20 gap-4">
            <h1 className="text-2xl font-bold text-gray-800">{tErrors('notFound')}</h1>
            <p className="text-gray-500 text-sm">{tErrors('notFoundMessage')}</p>
            <Link href="/" className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-primary-600 text-white text-sm rounded hover:bg-primary-700 transition-colors">
              {tErrors('goHome')}
            </Link>
          </main>
          <Footer />
        </div>
      </>
    );
  }

  return (
    <>
      <Head>
        <title>{page!.pageTitle}{SITE_TITLE_SUFFIX}</title>
      </Head>
      <div className="flex flex-col min-h-screen bg-white">
        <AgoraHeader />
        <main id="main-content" className="flex-grow">
          <PageHero title={page!.pageTitle} logoSrc="/images/logos/Logo Point Ativo 12@300x.png" />
          <div className="relative z-0">
            <WaveBackground bgColor="#ffffff" />
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 w-full relative z-10">
              <CmsSlotRenderer slotId={page!.slotId} lang={lang} itemId={page!.itemId ?? undefined} />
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
