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
const IconLayers = () => (
  <svg className="w-14 h-14" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
      d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5" />
  </svg>
);
const IconMap = () => (
  <svg className="w-14 h-14" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
      d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
  </svg>
);
const IconAcademy = () => (
  <svg className="w-14 h-14" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
      d="M12 14l9-5-9-5-9 5 9 5z" />
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
      d="M12 14l6.16-3.422a12.083 12.083 0 01.665 6.479A11.952 11.952 0 0012 20.055a11.952 11.952 0 00-6.824-2.998 12.078 12.078 0 01.665-6.479L12 14z" />
  </svg>
);
const IconBook = () => (
  <svg className="w-14 h-14" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
      d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
  </svg>
);
const IconMail = () => (
  <svg className="w-14 h-14" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
      d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
  </svg>
);

/* ── Page ─────────────────────────────────────────────────────── */
export default function SmosPage() {
  const t = useTranslations('smos');

  const navItems: SystemNavItem[] = [
    { icon: <IconInfo />, title: t('nav.sobreSmos'), href: 'https://smos.dgterritorio.gov.pt/sobre-o-smos', isExternal: true },
    { icon: <IconLayers />, title: t('nav.produtos'), href: 'https://smos.dgterritorio.gov.pt/familias-de-produtos', isExternal: true },
    { icon: <IconMap />, title: t('nav.visualizadores'), href: 'https://smos.dgterritorio.gov.pt/visualizadores', isExternal: true },
    { icon: <IconAcademy />, title: t('nav.academia'), href: 'https://smos.dgterritorio.gov.pt/cursos-e-seminarios', isExternal: true },
    { icon: <IconBook />, title: t('nav.biblioteca'), href: 'https://smos.dgterritorio.gov.pt/relatorios-e-documentos-tecnicos', isExternal: true },
    { icon: <IconMail />, title: t('nav.contactos'), href: 'https://smos.dgterritorio.gov.pt/formulario-contacto', isExternal: true },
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
        logoSrc="/images/logos/SMOS Ativo 11@300x.png"
        description={t('description')}
        navigationItems={navItems}
      />
    </>
  );
}

export async function getServerSideProps(context: GetServerSidePropsContext) {
  return getI18nProps(context);
}

