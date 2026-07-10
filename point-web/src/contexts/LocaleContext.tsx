import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useRouter } from 'next/router';
import { Locale, locales, defaultLocale } from '@/i18n';

interface LocaleContextType {
  locale: Locale;
  setLocale: (locale: Locale) => void;
}

const LocaleContext = createContext<LocaleContextType | undefined>(undefined);

export function LocaleProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [locale, setLocaleState] = useState<Locale>(
    (router.locale as Locale) || defaultLocale
  );

  useEffect(() => {
    if (router.locale && locales.includes(router.locale as Locale)) {
      setLocaleState(router.locale as Locale);
    }
  }, [router.locale]);

  const setLocale = (newLocale: Locale) => {
    setLocaleState(newLocale);
    router.push(router.pathname, router.asPath, { locale: newLocale });
  };

  return (
    <LocaleContext.Provider value={{ locale, setLocale }}>
      {children}
    </LocaleContext.Provider>
  );
}

export function useLocaleContext() {
  const context = useContext(LocaleContext);
  if (context === undefined) {
    throw new Error('useLocaleContext must be used within a LocaleProvider');
  }
  return context;
}

