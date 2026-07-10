import React, { useEffect } from 'react';
import Image from 'next/image';
import { useLogo } from '@/contexts/LogoContext';

const DEFAULT_BACKGROUND_IMAGE = '/images/bg/panorama_vascoa2.webp';

export interface PageHeroProps {
  title: string;
  subtitle?: string;
  imageSrc?: string;
  logoSrc?: string;
}

export const PageHero: React.FC<PageHeroProps> = ({
  title,
  subtitle,
  imageSrc = DEFAULT_BACKGROUND_IMAGE,
  logoSrc,
}) => {
  const { setLogoSrc } = useLogo();

  useEffect(() => {
    setLogoSrc(logoSrc ?? null);
    return () => setLogoSrc(null);
  }, [logoSrc, setLogoSrc]);

  return (
    <div data-hero-section className="-mt-[100px] relative overflow-hidden min-h-[350px]">
      <img
        src={imageSrc}
        alt=""
        aria-hidden="true"
        className="absolute inset-0 w-full h-full object-cover pointer-events-none"
      />
      <div className="absolute inset-0 bg-black/15 backdrop-blur-sm pointer-events-none" />
      {/* Top gradient — darkens the navbar overlap area and fades to transparent */}
      <div className="absolute top-0 left-0 right-0 h-[220px] bg-gradient-to-b from-black/70 to-transparent pointer-events-none z-[1]" />

      <div className="relative z-10 text-white pt-[100px] pb-10">
        {/* Title and subtitle — centered */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col items-center text-center gap-4">
            <h1 className="text-2xl md:text-3xl font-bold drop-shadow-[0_2px_8px_rgba(0,0,0,0.7)]">
              {title}
            </h1>
            {subtitle && (
              <p className="text-white text-base md:text-lg max-w-3xl leading-relaxed drop-shadow-[0_1px_4px_rgba(0,0,0,0.6)]">
                {subtitle}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
