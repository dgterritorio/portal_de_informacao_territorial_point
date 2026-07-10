import { useState, useEffect } from 'react';
import { loadRuntimeConfig } from '@/lib/runtimeConfig';

export interface DgtNavItem {
  title: string;
  url: string;
  children?: DgtNavItem[];
}

interface UseDgtNavigationResult {
  items: DgtNavItem[];
  isLoading: boolean;
}

/**
 * Fetches the DGT website navigation tree from the backend scraper cache.
 *
 * @param locale - BCP-47 locale string from Next.js router (e.g. "pt", "en").
 *   When the user switches language the hook re-fetches automatically.
 *   Defaults to "pt" when omitted or undefined.
 *
 * - On first render `isLoading` is true and `items` is empty.
 * - On success `items` contains the full DGT nav tree (roots + children),
 *   with titles translated to the requested language.
 * - On error the hook logs a warning and leaves `items` empty so the
 *   caller can fall back to hardcoded defaults.
 */
export function useDgtNavigation(locale?: string): UseDgtNavigationResult {
  const [items, setItems] = useState<DgtNavItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Normalise to the base language code ("en-US" → "en")
  const lang = (locale ?? 'pt').split('-')[0].toLowerCase();

  useEffect(() => {
    let cancelled = false;
    // Clear stale items immediately so old-locale content is not shown
    // while the new-locale fetch is in-flight.
    setItems([]);
    setIsLoading(true);

    (async () => {
      try {
        const config = await loadRuntimeConfig();
        const res = await fetch(`${config.apiBaseUrl}/api/dgt/navigation?lang=${lang}`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data: DgtNavItem[] = await res.json();
        if (!cancelled) setItems(data);
      } catch (err) {
        console.warn('useDgtNavigation: could not load DGT navigation —', err);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    })();

    return () => { cancelled = true; };
  }, [lang]); // re-fetch whenever the active language changes

  return { items, isLoading };
}

