import React from 'react';
import Head from 'next/head';
import { GetServerSidePropsContext } from 'next';
import { useTranslations } from 'next-intl';
import { getI18nProps } from '@/lib/i18n';
import { SystemPageTemplate, SystemNavItem } from '@/components/SystemPageTemplate';

/* ── Inline SVG icons ─────────────────────────────────────────── */
const IconInfo = () => (
  <svg className="w-14 h-14" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
      d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
  </svg>
);
const IconChart = () => (
  <svg className="w-14 h-14" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
      d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
  </svg>
);
const IconStar = () => (
  <svg className="w-14 h-14" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
      d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
  </svg>
);
const IconDocument = () => (
  <svg className="w-14 h-14" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
      d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
  </svg>
);
const IconGlobe = () => (
  <svg className="w-14 h-14" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
      d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
  </svg>
);

/* ── Page ─────────────────────────────────────────────────────── */
export default function OotuPage() {
  const t = useTranslations('ootu');

  const navItems: SystemNavItem[] = [
    { icon: <IconChart />, title: t('nav.indicadores'), href: 'https://ootu.dgterritorio.gov.pt', isExternal: true },
    { icon: <IconStar />, title: t('nav.iniciativas'), href: 'https://ootu.dgterritorio.gov.pt', isExternal: true },
    { icon: <IconDocument />, title: t('nav.publicacoes'), href: 'https://ootu.dgterritorio.gov.pt', isExternal: true },
    { icon: <IconGlobe />, title: t('nav.redes'), href: 'https://ootu.dgterritorio.gov.pt', isExternal: true },
  ];

  return (
    <>
      <Head>
        <title>{t('pageTitle')}</title>
        <meta name="description" content={t('pageDescription')} />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="/favicon.ico" />
      </Head>

      <SystemPageTemplate
        logoSrc="/images/logos/OOTU Ativo 11@300x.png"
        description={t('description')}
        navigationItems={navItems}
      />
    </>
  );
}

export async function getServerSideProps(context: GetServerSidePropsContext) {
  return getI18nProps(context);
}

