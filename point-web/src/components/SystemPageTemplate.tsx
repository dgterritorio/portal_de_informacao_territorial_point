import React, { useEffect } from 'react';
import Link from 'next/link';
import { AgoraHeader } from './AgoraHeader';
import { Footer } from './Footer';
import { useLogo } from '@/contexts/LogoContext';

export interface SystemNavItem {
  icon: React.ReactNode;
  title: string;
  description?: string;
  href: string;
  isExternal?: boolean;
  /** Optional section label; items with the same section are grouped under a separator heading */
  section?: string | null;
}

export interface SystemPageTemplateProps {
  description: string;
  logoSrc?: string;
  navigationItems: SystemNavItem[];
}

export const SystemPageTemplate: React.FC<SystemPageTemplateProps> = ({
  description,
  logoSrc,
  navigationItems,
}) => {
  const { setLogoSrc } = useLogo();

  useEffect(() => {
    setLogoSrc(logoSrc ?? null);
    return () => setLogoSrc(null);
  }, [logoSrc, setLogoSrc]);

  return (
    <div className="flex flex-col min-h-screen bg-white">
      <main id="main-content" data-testid="system-page-content" className="flex-grow flex flex-col">
        <AgoraHeader />

        {/* Full-height background wrapper — banner image extends to footer */}
        <div className="-mt-[100px] relative flex-grow overflow-hidden min-h-[480px]">
          {/* Background image */}
          <img
            src="/images/bg/farol.webp"
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-cover pointer-events-none"
          />
          {/* Dark overlay */}
          <div className="absolute inset-0 bg-black/15 backdrop-blur-sm pointer-events-none" />
          {/* Top gradient — darkens the navbar overlap area and fades to transparent */}
          <div className="absolute top-0 left-0 right-0 h-[220px] bg-gradient-to-b from-black/70 to-transparent pointer-events-none z-[1]" />

          {/* Hero content — floats above background */}
          <div data-hero-section className="relative z-10 text-white pt-[100px] pb-14">
            {/* Hero text — centered */}
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="flex flex-col items-center text-center gap-6">
                <div>
                  <p className="text-white text-base md:text-lg max-w-3xl leading-relaxed drop-shadow-[0_1px_4px_rgba(0,0,0,0.6)]">
                    {description}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Navigation cards grid — grouped by section with separator headings */}
          <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
            {(() => {
              // Group nav items by section value: unsectioned items first, then each
              // named section once (regardless of how items are ordered in the list).
              const defaultItems: SystemNavItem[] = [];
              const sectionMap = new Map<string, SystemNavItem[]>();
              const sectionOrder: string[] = [];

              navigationItems.forEach((item) => {
                const sec = item.section ?? null;
                if (sec === null) {
                  defaultItems.push(item);
                } else {
                  if (!sectionMap.has(sec)) {
                    sectionMap.set(sec, []);
                    sectionOrder.push(sec);
                  }
                  sectionMap.get(sec)!.push(item);
                }
              });

              const groups: { section: string | null; items: SystemNavItem[] }[] = [];
              if (defaultItems.length > 0) {
                groups.push({ section: null, items: defaultItems });
              }
              sectionOrder.forEach((sec) => {
                groups.push({ section: sec, items: sectionMap.get(sec)! });
              });

              return groups.map((group, groupIndex) => (
                <div key={group.section ?? `default-${groupIndex}`}>
                  {/* Section separator heading — only for named sections */}
                  {group.section && (
                    <div className="mb-6 mt-12 first:mt-6">
                      <h3 className="text-lg font-semibold text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.6)]">
                        {group.section}
                      </h3>
                      <div className="mt-2 h-px bg-white/30" />
                    </div>
                  )}
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-5">
                    {group.items.map((item, index) => {
                      const cardContent = (
                        <div
                          className="flex flex-col items-center text-center gap-3 p-6 bg-white/80 backdrop-blur rounded-xl border border-white/40 shadow-sm hover:shadow-md hover:border-primary-300 hover:-translate-y-1 transition-all duration-200 cursor-pointer h-full"
                        >
                          <div className="w-28 h-28 flex items-center justify-center rounded-full bg-primary-50 text-primary-600 flex-shrink-0">
                            {item.icon}
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-gray-800 leading-snug">{item.title}</p>
                            {item.description && (
                              <p className="text-xs text-gray-700 mt-1 leading-snug">{item.description}</p>
                            )}
                          </div>
                        </div>
                      );

                      return item.isExternal ? (
                        <a
                          key={`${group.section}-${index}`}
                          href={item.href}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="block h-full"
                        >
                          {cardContent}
                        </a>
                      ) : (
                        <Link key={`${group.section}-${index}`} href={item.href} className="block h-full">
                          {cardContent}
                        </Link>
                      );
                    })}
                  </div>
                </div>
              ));
            })()}
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};
