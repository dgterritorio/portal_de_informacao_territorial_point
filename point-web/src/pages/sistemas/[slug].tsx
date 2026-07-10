import React, { useEffect } from 'react';
import Head from 'next/head';
import { GetServerSidePropsContext } from 'next';
import { useRouter } from 'next/router';
import { useTranslations } from 'next-intl';
import { getI18nProps } from '@/lib/i18n';
import { SystemPageTemplate, SystemNavItem } from '@/components/SystemPageTemplate';
import { useInfoSystemBySlug } from '@/hooks/useInfoSystemBySlug';
import { getSystemIcon } from '@/components/SystemIcons';
import { IntelligtExplorer } from '@/components/IntelligtExplorer';
import { AgoraHeader } from '@/components/AgoraHeader';
import { Footer } from '@/components/Footer';
import { useLogo } from '@/contexts/LogoContext';

export default function SistemaPage() {
  const router = useRouter();
  const { slug } = router.query;
  const ti = useTranslations('intelligt');
  const { setLogoSrc } = useLogo();

  const { system, isLoading, notFound } = useInfoSystemBySlug(
    typeof slug === 'string' ? slug : null
  );

  // Set InteliGT logo when the slug matches (hook must be at top level)
  const isIntelligt = system?.slug === 'intelligt';
  useEffect(() => {
    if (isIntelligt) {
      setLogoSrc('/images/logos/InteliGT Ativo 19@300x.png');
      return () => setLogoSrc(null);
    }
  }, [isIntelligt, setLogoSrc]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600" />
      </div>
    );
  }

  if (notFound || !system) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">404</h1>
          <p className="text-gray-600">Sistema de Informação não encontrado.</p>
        </div>
      </div>
    );
  }

  // InteliGT has a dedicated interactive explorer — render it instead of nav cards
  if (system.slug === 'intelligt') {
    return (
      <>
        <Head>
          <title>{ti('pageTitle')}</title>
          <meta name="description" content={ti('pageDescription')} />
        </Head>
        <div className="flex flex-col min-h-screen bg-white">
          <main id="main-content" className="flex-grow">
            <AgoraHeader />

            {/* Hero banner — same pattern as SystemPageTemplate */}
            <div data-hero-section className="-mt-[100px] relative bg-gray-900 text-white pt-28 pb-20 overflow-hidden">
              <img
                src="/images/bg/alcochete.webp"
                alt=""
                aria-hidden="true"
                className="absolute inset-0 w-full h-full object-cover scale-105 pointer-events-none"
              />
              <div className="absolute inset-0 bg-black/15 backdrop-blur-sm pointer-events-none" />
              <div className="absolute top-0 left-0 right-0 h-[220px] bg-gradient-to-b from-black/70 to-transparent pointer-events-none z-[1]" />
              <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex flex-col items-center text-center gap-6">
                  <div>
                    <h1 className="text-2xl md:text-3xl font-bold mb-3 drop-shadow-[0_2px_8px_rgba(0,0,0,0.7)]">{ti('fullName')}</h1>
                    <p className="text-gray-200 text-base md:text-lg max-w-3xl leading-relaxed drop-shadow-[0_1px_4px_rgba(0,0,0,0.6)]">
                      {ti('description')}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Explorer form + results */}
            <IntelligtExplorer />
          </main>

          <Footer />
        </div>
      </>
    );
  }

  // Filter enabled nav items and sort by displayOrder
  const navItems: SystemNavItem[] = (system.navItems || [])
    .filter((item) => item.enabled)
    .sort((a, b) => a.displayOrder - b.displayOrder)
    .map((item) => ({
      icon: getSystemIcon(item.iconKey),
      title: item.title,
      description: item.description || undefined,
      href: item.href,
      isExternal: item.isExternal,
      section: item.section ?? undefined,
    }));

  return (
    <>
      <Head>
        <title>PoInT | {system.acronym}</title>
        <meta name="description" content={system.description || `${system.acronym} - ${system.fullName}`} />
      </Head>
      <SystemPageTemplate
        description={system.description || ''}
        logoSrc={system.logoSrc || undefined}
        navigationItems={navItems}
      />
    </>
  );
}

export async function getServerSideProps(context: GetServerSidePropsContext) {
  return {
    props: {
      ...(await getI18nProps(context)),
    },
  };
}