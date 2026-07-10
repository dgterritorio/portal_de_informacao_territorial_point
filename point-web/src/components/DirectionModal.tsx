import React, { useState, useEffect, useMemo } from 'react';
import ReactDOM from 'react-dom';
import Link from 'next/link';
import { useTranslations } from 'next-intl';
import { DirectionCategory, DirectionOption } from '@/data/directionData';

interface DirectionModalProps {
  category: DirectionCategory | null;
  isOpen: boolean;
  onClose: () => void;
  categoryTitle: string;
  categoryDescription: string;
  getOptionTitle: (option: DirectionOption) => string;
  getOptionDescription: (option: DirectionOption) => string;
}

export const DirectionModal: React.FC<DirectionModalProps> = ({
  category,
  isOpen,
  onClose,
  categoryTitle,
  categoryDescription,
  getOptionTitle,
  getOptionDescription,
}) => {
  const t = useTranslations('direction');
  const [mounted, setMounted] = useState(false);
  const [query, setQuery] = useState('');

  useEffect(() => { setMounted(true); }, []);

  useEffect(() => {
    if (!isOpen) setQuery('');
  }, [isOpen, category]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const filteredOptions = useMemo(() => {
    if (!category) return [];
    const q = query.trim().toLowerCase();
    if (!q) return category.options;
    return category.options.filter(opt => {
      const title = (opt.titleKey ?? '').toLowerCase();
      const desc = (opt.descriptionKey ?? '').toLowerCase();
      return title.includes(q) || desc.includes(q);
    });
  }, [category, query]);

  if (!mounted || !isOpen || !category) return null;

  const modalContent = (
    <div className="fixed inset-0 z-[9998] overflow-y-auto">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Panel */}
      <div className="flex min-h-full items-center justify-center p-4">
        <div className="relative bg-white rounded-2xl shadow-2xl max-w-5xl w-full max-h-[90vh] overflow-hidden flex flex-col">

          {/* ── Close button ── */}
          <button
            onClick={onClose}
            aria-label={t('close')}
            className="absolute top-3 right-3 z-10 p-1.5 rounded-lg text-white/50 hover:text-white hover:bg-white/15 transition-colors"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>

          {/* ── Header — warm-smoke, matches search panel ── */}
          <div className="bg-[#1e1b26] px-6 py-5 flex-shrink-0">
            <div className="flex items-center gap-4">
              <div className="flex-1 min-w-0">
                <h2 className="text-2xl font-bold text-white leading-tight">
                  {categoryTitle}
                </h2>
                {categoryDescription && categoryDescription !== categoryTitle && (
                  <p className="text-sm text-white/65 mt-1 leading-relaxed line-clamp-2">
                    {categoryDescription}
                  </p>
                )}
                {query && (
                  <p className="text-xs text-white/45 mt-1.5">
                    {filteredOptions.length} / {category.options.length}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* ── Search bar ── */}
          <div className="px-5 py-3 border-b border-[#ede9f4] flex-shrink-0">
            <div className="flex items-center gap-2.5 bg-[#f5f3f7] border border-[#e4dff0] rounded-full px-4 py-2.5 focus-within:border-[#b8aed4] focus-within:ring-2 focus-within:ring-[#e4dff0] transition-all">
              <svg className="w-4 h-4 text-[#7a6e96] flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <input
                type="text"
                value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder={t('filterPlaceholder')}
                className="flex-1 text-sm bg-transparent outline-none text-[#18141f] placeholder-[#9e92b4]"
                autoFocus={false}
              />
              {query && (
                <button
                  onClick={() => setQuery('')}
                  className="text-[#7a6e96] hover:text-[#6b5f80] transition-colors"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              )}
            </div>
          </div>

          {/* ── Options list ── */}
          <div className="overflow-y-auto flex-1">
            {filteredOptions.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 gap-3">
                <svg className="w-10 h-10 text-[#c4b8d8]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                <p className="text-sm text-[#5a4e72]">{t('noResults')}</p>
              </div>
            ) : (
              <div className="divide-y divide-[#f0ecf7]">
                {filteredOptions.map((option, index) => {
                  const optionTitle = getOptionTitle(option);
                  const optionDescription = getOptionDescription(option);
                  const rowBg = index % 2 === 0 ? '' : 'bg-[#faf8fc]';

                  const content = (
                    <div className={`group flex items-center gap-4 px-5 py-4 hover:bg-[#f0ecf7] transition-colors cursor-pointer ${rowBg}`}>
                      <div className="w-1 self-stretch rounded-full bg-[#1e1b26] opacity-0 group-hover:opacity-20 transition-opacity flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-[#18141f] group-hover:text-[#3d3060] transition-colors leading-snug">
                          {optionTitle}
                        </p>
                        {optionDescription && optionDescription !== optionTitle && (
                          <p className="text-sm text-[#6b5f80] mt-0.5 leading-relaxed line-clamp-2">
                            {optionDescription}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 flex-shrink-0">
                        {option.external && (
                          <span className="text-xs text-[#5a4e72] bg-[#ede9f4] px-2 py-0.5 rounded-full">
                            {t('externalLink')}
                          </span>
                        )}
                        <svg
                          className="w-4 h-4 text-[#7a6e96] group-hover:text-[#3d3060] group-hover:translate-x-0.5 transition-all"
                          fill="none" stroke="currentColor" viewBox="0 0 24 24"
                        >
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                        </svg>
                      </div>
                    </div>
                  );

                  return option.external ? (
                    <a key={option.id} href={option.url} target="_blank" rel="noopener noreferrer" className="block">
                      {content}
                    </a>
                  ) : (
                    <Link key={option.id} href={option.url} className="block">
                      {content}
                    </Link>
                  );
                })}
              </div>
            )}
          </div>

          {/* ── Footer ── */}
          <div className="bg-[#f7f4fb] px-6 py-4 border-t border-[#ede9f4] flex justify-end">
            <button
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-[#3d3060] hover:text-[#1e1b26] bg-white hover:bg-[#f0ecf7] border border-[#e4dff0] rounded-lg transition-colors"
            >
              {t('close')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return ReactDOM.createPortal(modalContent, document.body);
};
