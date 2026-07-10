import { useState, useEffect } from 'react';
import { loadRuntimeConfig } from '@/lib/runtimeConfig';
import { CmsPage } from '@/hooks/useCmsPages';

interface UseCmsPageBySlugResult {
  page: CmsPage | null;
  isLoading: boolean;
  error: string | null;
  notFound: boolean;
}

/**
 * React hook for fetching a single CMS page by its URL slug.
 *
 * Usage:
 *   const { page, isLoading, notFound } = useCmsPageBySlug('dgt/quem-somos');
 */
export function useCmsPageBySlug(slug: string | null): UseCmsPageBySlugResult {
  const [page, setPage] = useState<CmsPage | null>(null);
  const [isLoading, setIsLoading] = useState(!!slug);
  const [error, setError] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!slug) {
      setIsLoading(false);
      return;
    }

    let cancelled = false;
    setPage(null);
    setIsLoading(true);
    setError(null);
    setNotFound(false);

    (async () => {
      try {
        const config = await loadRuntimeConfig();
        const params = new URLSearchParams({ slug });
        const url = `${config.apiBaseUrl}/api/cms/pages/by-path?${params}`;
        const response = await fetch(url);

        if (response.status === 404) {
          if (!cancelled) {
            setNotFound(true);
          }
          return;
        }

        if (!response.ok) {
          throw new Error(`CMS page fetch failed: ${response.status}`);
        }

        const json: CmsPage = await response.json();
        if (!cancelled) {
          setPage(json);
        }
      } catch (err) {
        if (!cancelled) {
          console.error(`Error fetching CMS page '${slug}':`, err);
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
  }, [slug]);

  return { page, isLoading, error, notFound };
}
