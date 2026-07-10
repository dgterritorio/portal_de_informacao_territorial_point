import { useState, useEffect } from 'react';
import { loadRuntimeConfig } from '@/lib/runtimeConfig';
import { useRouter } from 'next/router';

export interface InfoSystemNavItem {
  id: string | null;
  title: string;
  description: string | null;
  href: string;
  isExternal: boolean;
  iconKey: string | null;
  /** Optional section label for grouping nav items under a separator heading; null = default/untitled group */
  section: string | null;
  displayOrder: number;
  enabled: boolean;
  /** Source of this nav item: "database" (managed in backoffice) or "cms" (from Drupal CMS slot) */
  source: 'database' | 'cms';
}

export interface InfoSystemDetail {
  id: string;
  slug: string;
  acronym: string;
  fullName: string;
  description: string | null;
  systemUrl: string | null;
  logoSrc: string | null;
  iconKey: string | null;
  menuDescription: string | null;
  menuOrder: number;
  menuEnabled: boolean;
  pageEnabled: boolean;
  slotId: string | null;
  navItems: InfoSystemNavItem[];
}

interface UseInfoSystemBySlugResult {
  system: InfoSystemDetail | null;
  isLoading: boolean;
  error: string | null;
  notFound: boolean;
}

/**
 * React hook for fetching a single info system by its URL slug.
 * Passes the current locale as the `lang` parameter so CMS slot content
 * is fetched in the correct language.
 *
 * Usage:
 *   const { system, isLoading, notFound } = useInfoSystemBySlug('snig');
 */
export function useInfoSystemBySlug(slug: string | null): UseInfoSystemBySlugResult {
  const router = useRouter();
  const locale = router.locale || 'pt';
  const [system, setSystem] = useState<InfoSystemDetail | null>(null);
  const [isLoading, setIsLoading] = useState(!!slug);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!slug) {
      setIsLoading(false);
      return;
    }

    let cancelled = false;
    setSystem(null);
    setIsLoading(true);
    setError(null);
    setNotFound(false);

    (async () => {
      try {
        const config = await loadRuntimeConfig();
        const url = `${config.apiBaseUrl}/api/info-systems/${encodeURIComponent(slug)}?lang=${locale}`;
        const response = await fetch(url);

        if (response.status === 404) {
          if (!cancelled) {
            setNotFound(true);
          }
          return;
        }

        if (!response.ok) {
          throw new Error(`Info system fetch failed: ${response.status}`);
        }

        const json: InfoSystemDetail = await response.json();
        if (!cancelled) {
          setSystem(json);
        }
      } catch (err) {
        if (!cancelled) {
          console.error(`Error fetching info system '${slug}':`, err);
          setError(err instanceof Error ? err.message : 'Unknown error');
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [slug, locale]);

  return { system, isLoading, error, notFound };
}