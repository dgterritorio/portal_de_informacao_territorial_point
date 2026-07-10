import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useTranslations } from 'next-intl';
import type { NewsItem } from './NewsWidget';
import { formatDate, buildImageUrl, NEWS_IMAGE_WIDTH, NEWS_IMAGE_HEIGHT } from '@/utils/news';

export interface NewsCarouselProps {
  items: NewsItem[];
  apiBaseUrl: string;
  onSelect: (item: NewsItem) => void;
}

const TRANSITION_MS = 500;
const AUTOPLAY_MS = 7000;

type Direction = 'next' | 'prev';

const PlaceholderImage: React.FC<{ className?: string }> = ({ className }) => (
  <div
    className={`bg-gradient-to-br from-primary-500 to-primary-800 flex items-center justify-center ${className}`}
  >
    <svg
      className="w-12 h-12 text-white/30"
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={1}
        d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
      />
    </svg>
  </div>
);

const ChevronLeft = () => (
  <svg aria-hidden="true" className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
  </svg>
);

const ChevronRight = () => (
  <svg aria-hidden="true" className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
  </svg>
);

export const NewsCarousel: React.FC<NewsCarouselProps> = ({
  items,
  apiBaseUrl,
  onSelect,
}) => {
  const t = useTranslations('news');
  const [activeIndex, setActiveIndex] = useState(0);
  const [prevIndex, setPrevIndex] = useState<number | null>(null);
  const [direction, setDirection] = useState<Direction>('next');
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [isPaused, setIsPaused] = useState(false);

  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  const transitionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (transitionTimerRef.current) clearTimeout(transitionTimerRef.current);
  }, []);

  const navigate = useCallback(
    (nextIdx: number, dir: Direction) => {
      if (isTransitioning || nextIdx === activeIndex) return;
      setDirection(dir);
      setPrevIndex(activeIndex);
      setActiveIndex(nextIdx);
      setIsTransitioning(true);
      if (transitionTimerRef.current) clearTimeout(transitionTimerRef.current);
      transitionTimerRef.current = setTimeout(
        () => {
          setPrevIndex(null);
          setIsTransitioning(false);
          transitionTimerRef.current = null;
        },
        reducedMotion ? 0 : TRANSITION_MS,
      );
    },
    [activeIndex, isTransitioning, reducedMotion],
  );

  const next = useCallback(
    () => navigate((activeIndex + 1) % items.length, 'next'),
    [activeIndex, items.length, navigate],
  );

  const prev = useCallback(
    () => navigate((activeIndex - 1 + items.length) % items.length, 'prev'),
    [activeIndex, items.length, navigate],
  );

  // Stable ref so the timeout closure always calls the latest `next`
  const nextRef = useRef(next);
  useEffect(() => { nextRef.current = next; }, [next]);

  useEffect(() => {
    if (reducedMotion || isPaused || isTransitioning) return;
    const id = setTimeout(() => nextRef.current(), AUTOPLAY_MS);
    return () => clearTimeout(id);
  }, [activeIndex, isPaused, isTransitioning, reducedMotion]);

  const slideClass = (index: number): string => {
    const base = 'absolute inset-0 w-full h-full text-left flex flex-col';
    if (index === activeIndex) {
      if (!isTransitioning) return base;
      return `${base} ${direction === 'next' ? 'animate-slide-in-right' : 'animate-slide-in-left'}`;
    }
    if (index === prevIndex) {
      return `${base} pointer-events-none ${direction === 'next' ? 'animate-slide-out-left' : 'animate-slide-out-right'}`;
    }
    return 'hidden';
  };

  return (
    <div
      role="region"
      aria-label={t('carousel')}
      className="relative overflow-hidden rounded-2xl shadow-lg bg-white h-full"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onKeyDown={(e) => {
        if (e.key === 'ArrowRight') { e.preventDefault(); next(); }
        if (e.key === 'ArrowLeft')  { e.preventDefault(); prev(); }
      }}
      tabIndex={-1}
    >
      {items.map((item, index) => {
        const isActive = index === activeIndex;
        const isExiting = index === prevIndex;
        if (!isActive && !isExiting) return null;

        return (
          <button
            key={item.id}
            type="button"
            data-slide
            className={slideClass(index)}
            aria-hidden={!isActive || undefined}
            tabIndex={isActive ? 0 : -1}
            onClick={() => { if (isActive) onSelect(item); }}
          >
            {/* Image layer */}
            <div className="flex-1 relative overflow-hidden">
              {item.imageUrl ? (
                <img
                  src={buildImageUrl(item.imageUrl, apiBaseUrl)}
                  alt={item.title}
                  width={NEWS_IMAGE_WIDTH}
                  height={NEWS_IMAGE_HEIGHT}
                  className="absolute inset-0 w-full h-full object-cover"
                />
              ) : (
                <PlaceholderImage className="absolute inset-0" />
              )}
            </div>

            {/* Compact text strip */}
            <div className="h-[68px] flex-shrink-0 bg-white border-t border-gray-100 px-4 flex flex-col justify-center gap-0.5">
              {item.date && (
                <span className="text-[10px] font-semibold uppercase tracking-wide text-primary-600">
                  {formatDate(item.date)}
                </span>
              )}
              <h3 className="text-sm font-bold text-gray-900 leading-snug line-clamp-2">
                {item.title}
              </h3>
            </div>
          </button>
        );
      })}

      {/* Nav buttons — positioned over image area only */}
      <div className="absolute inset-x-0 top-0 bottom-[68px] pointer-events-none">
        <button
          type="button"
          onClick={(e) => { e.stopPropagation(); prev(); }}
          className="absolute left-3 top-1/2 -translate-y-1/2 z-10 p-2 rounded-full bg-black/40 hover:bg-black/60 text-white transition-colors pointer-events-auto"
          aria-label={t('prev')}
        >
          <ChevronLeft />
        </button>

        <button
          type="button"
          onClick={(e) => { e.stopPropagation(); next(); }}
          className="absolute right-3 top-1/2 -translate-y-1/2 z-10 p-2 rounded-full bg-black/40 hover:bg-black/60 text-white transition-colors pointer-events-auto"
          aria-label={t('next')}
        >
          <ChevronRight />
        </button>
      </div>

      {/* Progress bar — key resets the CSS animation on each slide change */}
      <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-gray-100 z-10">
        <div key={activeIndex} className="h-full bg-accent-blue animate-progress-bar" />
      </div>
    </div>
  );
};
