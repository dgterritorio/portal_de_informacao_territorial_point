import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/router';
import { locales, localeNames, type Locale } from '@/i18n';

export default function LanguageSwitcher({ variant = 'light' }: { variant?: 'light' | 'dark' }) {
  const router = useRouter();
  const { locale, pathname, query, asPath } = router;
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const handleLocaleChange = (newLocale: Locale) => {
    setIsOpen(false);
    // Force a full page reload to ensure getServerSideProps runs with new locale.
    // Use asPath (actual browser URL) instead of pathname (which contains [slug]
    // for dynamic routes). Strip any existing locale prefix, then add the new one.
    let pathWithoutLocale = asPath;
    for (const loc of locales) {
      if (asPath.startsWith(`/${loc}/`) || asPath === `/${loc}`) {
        pathWithoutLocale = asPath.slice(loc.length + 1) || '/';
        break;
      }
    }
    const newUrl = newLocale === 'pt' ? pathWithoutLocale : `/${newLocale}${pathWithoutLocale}`;
    window.location.href = newUrl;
  };

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div data-testid="language-switcher" className="relative h-[90px] flex items-center" ref={dropdownRef}>
      {/* Language Switcher Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`relative px-2 py-2 font-medium text-sm transition-all duration-300 flex items-center gap-1 ${
          variant === 'dark'
            ? isOpen ? 'text-white' : 'text-white hover:text-white'
            : isOpen ? 'text-primary-600' : 'text-gray-700 hover:text-primary-600'
        }`}
        aria-label={`${locale?.toUpperCase()} — Selecionar idioma`}
        aria-expanded={isOpen}
      >
        <span className="uppercase">{locale}</span>
        <svg
          className={`w-4 h-4 transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div className="absolute right-0 top-full w-48 bg-white rounded-lg shadow-xl border border-gray-200 py-2 z-50 animate-fade-in">
          {locales.map((loc) => (
            <button
              key={loc}
              onClick={() => handleLocaleChange(loc)}
              className="block w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-primary-50 hover:text-primary-600 transition-colors"
            >
              {localeNames[loc]}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

