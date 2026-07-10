import { useState } from 'react';
import React from 'react';
import Head from 'next/head';
import { GetServerSidePropsContext } from 'next';
import { useTranslations } from 'next-intl';
import { AgoraHeader } from '@/components/AgoraHeader';
import { Footer } from '@/components/Footer';
import { PageHero } from '@/components/PageHero';
import { IconRenderer } from '@/components/IconRenderer';
import { getI18nProps } from '@/lib/i18n';
import { WaveBackground } from '@/components/WaveBackground';

const SECTIONS = [
  { id: 'mapa',         icon: 'map',         items: ['search', 'filter', 'save', 'navigate'] },
  { id: 'observatorio', icon: 'observatory',  items: ['search', 'filter', 'save', 'indicators'] },
  { id: 'sistemas',     icon: 'systems',      items: ['snig', 'snit', 'snic', 'smos', 'bdnc'] },
  { id: 'intelligt',    icon: 'search',       items: ['pesquisar', 'parametros', 'pdm'] },
  { id: 'catalogo',     icon: 'catalog',      items: ['pesquisar', 'filtrar'] },
  { id: 'mensagens',    icon: 'messages',     items: ['receber', 'notificacoes'] },
  { id: 'intergeopt',   icon: 'systems',      items: ['sobre'] },
  { id: 'perfil',       icon: 'profile',      items: ['configure', 'alerts', 'favorites'] },
] as const;

export default function AjudaPage() {
  const t = useTranslations('ajuda');
  const [openSection, setOpenSection] = useState<string | null>('mapa');
  const [openItem, setOpenItem] = useState<string | null>(null);

  const toggleSection = (id: string) => {
    setOpenSection(openSection === id ? null : id);
    setOpenItem(null);
  };

  const toggleItem = (id: string) => {
    setOpenItem(openItem === id ? null : id);
  };

  return (
    <>
      <Head>
        <title>{t('pageTitle')}</title>
        <meta name="description" content={t('pageDescription')} />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="icon" href="/favicon.ico" />
      </Head>

      <div className="flex flex-col min-h-screen bg-white">
        <main id="main-content" className="flex-grow relative">
          <AgoraHeader />

          <PageHero
            title={t('title')}
            subtitle={t('subtitle')}
            imageSrc="/images/bg/porto.webp"
            logoSrc="/images/logos/Logo Point Ativo 12@300x.png"
          />

          <div className="relative z-0">
            <WaveBackground bgColor="#ffffff" />
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 relative z-10">
              <div className="max-w-5xl mx-auto">
                <div className="space-y-4">
                  {SECTIONS.map((section) => (
                    <div key={section.id} className="border border-gray-200 rounded-lg overflow-hidden bg-white">
                      <button
                        onClick={() => toggleSection(section.id)}
                        className={`w-full px-4 py-4 flex items-center gap-3 text-left transition-colors ${
                          openSection === section.id
                            ? 'bg-primary-50 text-primary-700'
                            : 'bg-gray-50 text-gray-700 hover:bg-primary-50 hover:text-primary-700'
                        }`}
                      >
                        <span className={`flex-shrink-0 ${openSection === section.id ? 'text-primary-600' : 'text-gray-400'}`}>
                          <IconRenderer name={section.icon} />
                        </span>
                        <span className="flex-1 font-medium">
                          {t(`sections.${section.id}.title`)}
                        </span>
                        <svg
                          className={`w-5 h-5 flex-shrink-0 transition-transform duration-200 ${
                            openSection === section.id ? 'rotate-180' : ''
                          }`}
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                      </button>

                      {openSection === section.id && (
                        <div className="divide-y divide-gray-100">
                          {section.items.map((itemKey) => {
                            const itemId = `${section.id}.${itemKey}`;
                            return (
                              <div key={itemKey}>
                                <button
                                  onClick={() => toggleItem(itemId)}
                                  className="w-full px-6 py-3 flex items-center gap-3 text-left hover:bg-gray-50 transition-colors"
                                >
                                  <svg
                                    className={`w-4 h-4 flex-shrink-0 text-gray-400 transition-transform duration-200 ${
                                      openItem === itemId ? 'rotate-90' : ''
                                    }`}
                                    fill="none"
                                    stroke="currentColor"
                                    viewBox="0 0 24 24"
                                  >
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                                  </svg>
                                  <span className="text-sm font-medium text-gray-700">
                                    {t(`sections.${section.id}.items.${itemKey}.title`)}
                                  </span>
                                </button>

                                {openItem === itemId && (
                                  <div className="px-6 pb-4 pl-12">
                                    <div
                                      className="text-sm text-gray-600 leading-relaxed prose prose-sm max-w-none"
                                      dangerouslySetInnerHTML={{ __html: t(`sections.${section.id}.items.${itemKey}.content`) }}
                                    />
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                <div className="mt-8 p-6 bg-gray-50 rounded-lg border border-gray-200">
                  <h2 className="text-lg font-medium text-gray-900 mb-2">
                    {t('contactTitle')}
                  </h2>
                  <p className="text-sm text-gray-600 mb-4">
                    {t('contactDescription')}
                  </p>
                  <a
                    href={t('contactUrl')}
                    className="inline-flex items-center text-sm font-medium text-primary-600 hover:text-primary-700"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {t('contactLink')}
                    <svg className="w-4 h-4 ml-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
                    </svg>
                  </a>
                </div>
              </div>
            </div>
          </div>
        </main>

        <Footer />
      </div>
    </>
  );
}

export async function getServerSideProps(context: GetServerSidePropsContext) {
  return getI18nProps(context, ['ajuda', 'common']);
}
