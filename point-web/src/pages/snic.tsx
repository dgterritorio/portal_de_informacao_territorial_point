import React from 'react';
import Head from 'next/head';
import { GetServerSidePropsContext } from 'next';
import { useTranslations } from 'next-intl';
import { getI18nProps } from '@/lib/i18n';
import { SystemPageTemplate, SystemNavItem } from '@/components/SystemPageTemplate';

/* ── Inline SVG icons ─────────────────────────────────────────── */
const IconSearch = () => (
  <svg className="w-14 h-14" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
      d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
  </svg>
);
const IconBuilding = () => (
  <svg className="w-14 h-14" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
      d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
  </svg>
);
const IconEye = () => (
  <svg className="w-14 h-14" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
      d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
      d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
  </svg>
);
const IconUsers = () => (
  <svg className="w-14 h-14" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
      d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
  </svg>
);
const IconDocument = () => (
  <svg className="w-14 h-14" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
      d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
  </svg>
);

/* ── Page ─────────────────────────────────────────────────────── */
export default function SnicPage() {
  const t = useTranslations('snic');

  const navItems: SystemNavItem[] = [
    { icon: <IconSearch />, title: t('nav.pesquisaPredios'), href: 'https://snic.dgterritorio.gov.pt/visualizadorCadastro', isExternal: true },
    { icon: <IconBuilding />, title: t('nav.snic'), href: 'https://www.dgterritorio.gov.pt/snic', isExternal: true },
    { icon: <IconEye />, title: t('nav.consultaPublica'), href: 'https://snic.dgterritorio.gov.pt/CNP/', isExternal: true },
    { icon: <IconUsers />, title: t('nav.tecnicosCadastro'), href: 'https://snic.dgterritorio.gov.pt/TCP', isExternal: true, section: 'Atividades de Cadastro Predial' },
    { icon: <IconBuilding />, title: t('nav.execucaoSimples'), href: 'https://snic.dgterritorio.gov.pt/ESC/', isExternal: true },
    { icon: <IconBuilding />, title: t('nav.integracaoCadastro'), href: 'https://snic.dgterritorio.gov.pt/INT/', isExternal: true },
    { icon: <IconBuilding />, title: t('nav.conservacaoCadastro'), href: 'https://snic.dgterritorio.gov.pt/CNS', isExternal: true },
    { icon: <IconDocument />, title: t('nav.atosNegociosJuridicos'), href: 'https://www.dgterritorio.gov.pt/snic/transformacao-fundiaria', isExternal: true },
    { icon: <IconDocument />, title: t('nav.apoioDecisaoFracionamento'), href: 'https://snic.dgterritorio.gov.pt/apoioFracionamento', isExternal: true },
    { icon: <IconBuilding />, title: t('nav.entidadesCadastroPredialColetivas'), href: 'https://snic.dgterritorio.gov.pt/ECC', isExternal: true, section: 'Atividades de Cadastro Predial' },
    { icon: <IconBuilding />, title: t('nav.entidadesFormadorasCadastro'), href: 'https://snic.dgterritorio.gov.pt/EFC', isExternal: true, section: 'Atividades de Cadastro Predial' },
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
        logoSrc="/images/logos/SNIC Ativo 19@300x.png"
        description={t('description')}
        navigationItems={navItems}
      />
    </>
  );
}

export async function getServerSideProps(context: GetServerSidePropsContext) {
  return getI18nProps(context);
}
