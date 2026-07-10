import { useState, useEffect, useCallback } from 'react';
import { loadRuntimeConfig } from '@/lib/runtimeConfig';

export interface CmsPage {
  id: string;
  slug: string;
  pageTitle: string;
  slotId: string;
  itemId: string | null;
  navLabel: string | null;
  navOrder: number;
  navEnabled: boolean;
  enabled: boolean;
}

export interface UseCmsPagesResult {
  pages: CmsPage[];
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
  contentDropdownLabel: string | null;
}

/**
 * React hook for fetching nav-enabled CMS pages ordered by navOrder.
 *
 * Usage:
 *   const { pages, isLoading, error } = useCmsPages();
 */
export function useCmsPages(): UseCmsPagesResult {
  const [pages, setPages] = useState<CmsPage[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [fetchCount, setFetchCount] = useState(0);
  const [contentDropdownLabel, setContentDropdownLabel] = useState<string | null>(null);

  const refetch = useCallback(() => setFetchCount((c) => c + 1), []);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setError(null);

    (async () => {
      try {
        const config = await loadRuntimeConfig();
        const baseUrl = config.apiBaseUrl;

        // Fetch CMS pages and dropdown label in parallel
        const [pagesResponse, settingsResponse] = await Promise.all([
          fetch(`${baseUrl}/api/cms/pages`),
          fetch(`${baseUrl}/api/cms/settings?key=contentDropdownLabel`),
        ]);

        if (!pagesResponse.ok) {
          throw new Error(`CMS pages fetch failed: ${pagesResponse.status}`);
        }

        const pagesJson: CmsPage[] = await pagesResponse.json();
        if (!cancelled) {
          setPages(pagesJson);
        }

        if (settingsResponse.ok) {
          const settingsJson = await settingsResponse.json();
          if (!cancelled && settingsJson?.value) {
            setContentDropdownLabel(settingsJson.value);
          }
        }
      } catch (err) {
        if (!cancelled) {
          console.error('Error fetching CMS pages:', err);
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
  }, [fetchCount]);

  return { pages, isLoading, error, refetch, contentDropdownLabel };
}
