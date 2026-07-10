import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/router';
import { useTranslations } from 'next-intl';
import { useCmsSlot, CmsContentItem } from '@/hooks/useCmsSlot';
import { loadRuntimeConfig } from '@/lib/runtimeConfig';
import { NewsArticleModal, NewsArticle } from '@/components/NewsArticleModal';
import { NewsCarousel } from '@/components/NewsCarousel';
import { NewsSidePanel } from '@/components/NewsSidePanel';
import { WaveBackground } from '@/components/WaveBackground';

export interface NewsItem {
  id: string;
  title: string;
  summary: string;
  date: string;
  imageUrl?: string;
  slug?: string;
  body?: string;
}

const ArrowRightIcon = () => (
  <svg
    className="w-4 h-4 group-hover:translate-x-1 transition-transform"
    fill="none"
    stroke="currentColor"
    viewBox="0 0 24 24"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={2}
      d="M9 5l7 7-7 7"
    />
  </svg>
);

export const NewsWidget: React.FC = () => {
  const t = useTranslations('news');
  const router = useRouter();
  const { items, isLoading, error } = useCmsSlot({
    slotId: 'dgt-news',
    lang: router.locale || 'pt',
    size: 10,
  });
  const [apiBaseUrl, setApiBaseUrl] = useState('');
  const [selectedArticle, setSelectedArticle] = useState<NewsItem | null>(null);

  useEffect(() => {
    loadRuntimeConfig().then((config) => setApiBaseUrl(config.apiBaseUrl));
  }, []);

  const news: NewsItem[] = items.map((item: CmsContentItem) => ({
    id: item.id,
    title: (item.fields.title as string) || '',
    summary: (item.fields.summary as string) || '',
    date: (item.fields.date as string) || '',
    imageUrl: (item.fields.image as string) || undefined,
    slug: (item.fields.slug as string) || undefined,
    body: (item.fields.body as string) || undefined,
  }));

  const SectionHeader = () => (
    <div className="flex items-center justify-between mb-6">
      <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-3">
        <span className="w-1 h-7 bg-primary-600 rounded-full inline-block" />
        {t('title')}
      </h2>
      <a
        href="https://www.dgterritorio.gov.pt/dgt/comunicacao"
        target="_blank" rel="noopener noreferrer"
        className="text-primary-600 hover:text-primary-700 font-medium text-sm flex items-center gap-1 group"
      >
        {t('viewAll')} <ArrowRightIcon />
      </a>
    </div>
  );

  if (isLoading) {
    return (
      <section className="bg-gray-50 py-10 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto">
          <SectionHeader />
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="lg:col-span-1 max-w-[470px] aspect-[47/45] rounded-2xl bg-gray-200 animate-pulse" />
            <div className="hidden lg:flex lg:col-span-1 flex-col gap-6">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="flex gap-4 bg-white rounded-xl p-4 shadow-sm">
                  <div className="w-28 aspect-[47/39] rounded-lg bg-gray-200 animate-pulse flex-shrink-0" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3 bg-gray-200 animate-pulse rounded w-1/3" />
                    <div className="h-4 bg-gray-200 animate-pulse rounded w-full" />
                    <div className="h-4 bg-gray-200 animate-pulse rounded w-3/4" />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    );
  }

  if (error || news.length === 0) {
    return (
      <section className="bg-gray-50 py-10 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto">
          <SectionHeader />
          <p className="text-center py-12 text-gray-700">
            {error ? t('error') : t('noNews')}
          </p>
        </div>
      </section>
    );
  }

  const carouselItems = news.slice(0, 5);
  const sideItems = news.slice(5,8);

  const modalArticle: NewsArticle | null = selectedArticle
    ? { ...selectedArticle, apiBaseUrl }
    : null;

  return (
    <section data-testid="news-widget" className="bg-gray-50 py-10 px-4 sm:px-6 lg:px-8 relative z-0">
      <WaveBackground bgColor="#f8fafc" />
      <div className="max-w-6xl mx-auto">
        <SectionHeader />
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="lg:col-span-1 max-w-[470px] aspect-[47/45]">
            <NewsCarousel
              items={carouselItems}
              apiBaseUrl={apiBaseUrl}
              onSelect={setSelectedArticle}
            />
          </div>
          <div className="hidden lg:flex lg:col-span-1 flex-col gap-6 h-full">
            <NewsSidePanel
              items={sideItems}
              apiBaseUrl={apiBaseUrl}
              onSelect={setSelectedArticle}
            />
          </div>
        </div>
      </div>

      <NewsArticleModal
        article={modalArticle}
        onClose={() => setSelectedArticle(null)}
      />
    </section>
  );
};
