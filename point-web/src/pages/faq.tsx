import { useState } from 'react';
import { useRouter } from 'next/router';
import Head from 'next/head';
import { GetServerSidePropsContext } from 'next';
import { useTranslations } from 'next-intl';
import { AgoraHeader } from '@/components/AgoraHeader';
import { Footer } from '@/components/Footer';
import { PageHero } from '@/components/PageHero';
import { getI18nProps } from '@/lib/i18n';
import { useCmsSlot, CmsContentItem } from '@/hooks/useCmsSlot';
import { sanitizeHtml } from '@/lib/sanitize';
import { WaveBackground } from '@/components/WaveBackground';

export default function FaqPage() {
  const t = useTranslations('faq');
  const router = useRouter();
  const { items, isLoading, error } = useCmsSlot({ slotId: 'faq', lang: router.locale || 'pt', size: 100 });

  const [openFaqId, setOpenFaqId] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>(t('allCategories'));

  // Map CMS items to FAQ shape
  const faqs = items.map((item: CmsContentItem) => ({
    id: item.id,
    question: (item.fields.question as string) || '',
    answer: (item.fields.answer as string) || '',
    category: (item.fields.category as string) || '',
  }));

  // Group FAQs by category
  const categories = [t('allCategories'), ...new Set(faqs.map((faq) => faq.category).filter(Boolean))];

  // Filter FAQs by selected category
  const filteredFaqs = selectedCategory === t('allCategories')
    ? faqs
    : faqs.filter((faq) => faq.category === selectedCategory);

  const toggleFaq = (id: string) => {
    setOpenFaqId(openFaqId === id ? null : id);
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
          {/* Header */}
          <AgoraHeader />

          <PageHero title={t('title')} subtitle={t('subtitle')} imageSrc="/images/bg/porto.webp" logoSrc="/images/logos/Logo Point Ativo 12@300x.png" />

        <div className="relative z-0">
          <WaveBackground bgColor="#ffffff" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 relative z-10">
          {/* Main Content */}
          <div className="max-w-5xl mx-auto">
            {/* Category Filter */}
            <div className="mb-6">
              <div className="flex flex-wrap gap-2">
                {categories.map((category) => (
                  <button
                    key={category}
                    onClick={() => setSelectedCategory(category)}
                    className={`px-3 py-1.5 rounded text-sm transition-colors duration-150 ${
                      selectedCategory === category
                        ? 'bg-primary-600 text-white'
                        : 'bg-white text-gray-600 border border-gray-200 hover:border-primary-400 hover:text-primary-600'
                    }`}
                  >
                    {category}
                  </button>
                ))}
              </div>
            </div>

            {/* Loading State */}
            {isLoading && (
              <div className="flex items-center justify-center py-12">
                <div className="text-center">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mx-auto mb-3"></div>
                  <p className="text-sm text-gray-700">{t('loading')}</p>
                </div>
              </div>
            )}

            {/* Error State */}
            {error && (
              <div className="bg-red-50 border border-red-200 rounded p-4 mb-4">
                <div className="flex items-start gap-3">
                  <svg className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <div>
                    <p className="text-sm font-medium text-red-700">{t('error')}</p>
                    <p className="text-sm text-red-600 mt-0.5">{t('errorMessage')}</p>
                  </div>
                </div>
              </div>
            )}

            {/* FAQ List */}
            {!isLoading && !error && filteredFaqs && (
              <div className="divide-y divide-gray-200 border-t border-gray-200 bg-white">
                {filteredFaqs.length === 0 ? (
                  <div className="py-10 text-center text-sm text-gray-700">
                    <p className="font-medium text-gray-700 mb-1">{t('emptyState')}</p>
                    <p>{t('emptyStateMessage')}</p>
                  </div>
                ) : (
                  filteredFaqs.map((faq) => (
                    <div key={faq.id}>
                      {/* Question Header */}
                      <button
                        onClick={() => toggleFaq(faq.id)}
                        className="w-full px-0 py-4 flex items-start justify-between text-left gap-4 hover:text-primary-600 transition-colors group"
                      >
                        <div className="flex-1">
                          <span className="text-xs text-gray-600 mb-1 block">{faq.category}</span>
                          <span className="text-sm font-medium text-gray-800 group-hover:text-primary-600 transition-colors">
                            {faq.question}
                          </span>
                        </div>
                        <svg
                          className={`w-4 h-4 text-gray-400 flex-shrink-0 mt-1 transition-transform duration-200 ${openFaqId === faq.id ? 'rotate-180' : ''}`}
                          fill="none" stroke="currentColor" viewBox="0 0 24 24"
                        >
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                      </button>

                      {/* Answer Content */}
                      {openFaqId === faq.id && (
                        <div className="pb-4 pl-0 pr-8">
                          <div
                            className="text-sm text-gray-600 leading-relaxed prose prose-sm max-w-none"
                            dangerouslySetInnerHTML={{ __html: sanitizeHtml(faq.answer) }}
                          />
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}

            {/* Help Section */}
            <div className="mt-10 pt-6 border-t border-gray-200 bg-white">
              <div className="flex items-start gap-3">
                <svg className="w-5 h-5 text-gray-400 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <div>
                  <p className="text-sm font-medium text-gray-800 mb-1">{t('helpSection.title')}</p>
                  <p className="text-sm text-gray-700 mb-3">{t('helpSection.description')}</p>
                  <a
                    href="mailto:suporte@dgterritorio.gov.pt"
                    className="inline-flex items-center gap-2 px-4 py-2 bg-primary-600 text-white text-sm rounded hover:bg-primary-700 transition-colors"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                    </svg>
                    {t('helpSection.contactButton')}
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
        </div>
        </main>

        {/* Footer */}
        <Footer />
      </div>
    </>
  );
}

export async function getServerSideProps(context: GetServerSidePropsContext) {
  return getI18nProps(context);
}

