import React, { useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { useTranslations } from 'next-intl';
import DOMPurify from 'isomorphic-dompurify';
import { formatDate, buildImageUrl, extractFirstParagraph, hasMultipleParagraphs, NEWS_IMAGE_WIDTH, NEWS_IMAGE_HEIGHT } from '@/utils/news';

const DGT_BASE_URL = 'https://www.dgterritorio.gov.pt';

export interface NewsArticle {
  id: string;
  title: string;
  summary: string;
  date: string;
  imageUrl?: string;
  slug?: string;
  body?: string;
  apiBaseUrl: string;
}

interface NewsArticleModalProps {
  article: NewsArticle | null;
  onClose: () => void;
}

const CloseIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
  </svg>
);

const ExternalLinkIcon = () => (
  <svg className="w-4 h-4 ml-1 inline" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
  </svg>
);

const PlaceholderImage: React.FC<{ className?: string }> = ({ className }) => (
  <div className={`bg-gradient-to-br from-primary-500 to-primary-800 flex items-center justify-center ${className}`}>
    <svg className="w-16 h-16 text-white/30" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
    </svg>
  </div>
);

export const NewsArticleModal: React.FC<NewsArticleModalProps> = ({
  article,
  onClose,
}) => {
  const t = useTranslations('news');

  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    },
    [onClose],
  );

  useEffect(() => {
    if (!article) return;

    document.addEventListener('keydown', handleKeyDown);
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
    };
  }, [article, handleKeyDown]);

  if (!article) return null;

  const resolvedImageUrl = buildImageUrl(article.imageUrl, article.apiBaseUrl);
  const externalUrl = article.slug ? `${DGT_BASE_URL}${article.slug}` : null;
  const fullBody = article.body ? DOMPurify.sanitize(article.body) : null;
  const sanitizedBody = extractFirstParagraph(fullBody);
  const isTruncated = hasMultipleParagraphs(fullBody);

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={article.title}
    >
      <div
        className="relative bg-white rounded-2xl shadow-2xl max-w-5xl w-full max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-10 p-2 rounded-full bg-white/90 hover:bg-white shadow-md text-gray-600 hover:text-gray-900 transition-colors"
          aria-label={t('close')}
        >
          <CloseIcon />
        </button>

        {/* Image header */}
        {resolvedImageUrl ? (
          <div className="relative max-w-[470px] aspect-[47/39] mx-auto overflow-hidden rounded-t-2xl">
            <img
              src={resolvedImageUrl}
              alt={article.title}
              width={NEWS_IMAGE_WIDTH}
              height={NEWS_IMAGE_HEIGHT}
              className="absolute inset-0 w-full h-full object-contain"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
          </div>
        ) : (
          <PlaceholderImage className="max-w-[470px] aspect-[47/39] mx-auto rounded-t-2xl" />
        )}

        {/* Content */}
        <div className="p-6 sm:p-8">
          {/* Date */}
          {article.date && (
            <span className="inline-block text-primary-600 text-xs font-semibold uppercase tracking-wide mb-3">
              {formatDate(article.date)}
            </span>
          )}

          {/* Title */}
          <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 leading-snug mb-4">
            {article.title}
          </h2>

          {/* Summary */}
          {article.summary && (
            <p className="text-gray-700 text-base leading-relaxed mb-4">
              {article.summary}
            </p>
          )}

          {/* Body — rendered as sanitized HTML, only the first paragraph */}
          {sanitizedBody && (
            <div
              className="prose prose-sm max-w-none text-gray-800 mb-6"
              dangerouslySetInnerHTML={{ __html: sanitizedBody }}
            />
          )}
          {isTruncated && (
            <p className="text-gray-400 text-sm italic mb-6 -mt-4">&hellip;</p>
          )}

          {/* External link */}
          {externalUrl && (
            <div className="pt-4 border-t border-gray-200">
              <a
                href={externalUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center text-primary-600 hover:text-primary-700 font-medium text-sm transition-colors"
              >
                {t('readOriginal')}
                <ExternalLinkIcon />
              </a>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
};
