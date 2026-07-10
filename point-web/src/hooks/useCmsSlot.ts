import { useState, useEffect, useCallback } from 'react';
import { loadRuntimeConfig } from '@/lib/runtimeConfig';

export interface CmsContentItem {
  id: string;
  fields: Record<string, unknown>;
  children?: CmsContentItem[];
}

export interface CmsSlotResponse {
  slotId: string;
  rendererHint: string;
  page: number;
  size: number;
  totalItems: number;
  items: CmsContentItem[];
}

interface UseCmsSlotOptions {
  /** Slot identifier, e.g. "faq", "news", "homepage-stats" */
  slotId: string;
  /** Language code, defaults to "pt" */
  lang?: string;
  /** Page number (0-based), defaults to 0 */
  page?: number;
  /** Page size, defaults to 20 */
  size?: number;
  /** Whether to fetch immediately, defaults to true */
  enabled?: boolean;
}

interface UseCmsSlotResult {
  data: CmsSlotResponse | null;
  items: CmsContentItem[];
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
}

/**
 * React hook for fetching content from a generic CMS slot.
 *
 * Usage:
 *   const { items, isLoading, error } = useCmsSlot({ slotId: 'faq', lang: 'pt' });
 */
export function useCmsSlot({
  slotId,
  lang = 'pt',
  page = 0,
  size = 20,
  enabled = true,
}: UseCmsSlotOptions): UseCmsSlotResult {
  const [data, setData] = useState<CmsSlotResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [fetchCount, setFetchCount] = useState(0);

  const refetch = useCallback(() => setFetchCount((c) => c + 1), []);

  useEffect(() => {
    if (!enabled || !slotId) {
      setIsLoading(false);
      return;
    }

    let cancelled = false;
    // Clear stale data immediately so old-locale content is not shown
    // while the new-locale fetch is in-flight.
    setData(null);
    setIsLoading(true);
    setError(null);

    (async () => {
      try {
        const config = await loadRuntimeConfig();
        const params = new URLSearchParams({
          lang,
          page: String(page),
          size: String(size),
        });
        const url = `${config.apiBaseUrl}/api/cms/content/${slotId}?${params}`;
        const response = await fetch(url);

        if (!response.ok) {
          throw new Error(`CMS slot fetch failed: ${response.status}`);
        }

        const json: CmsSlotResponse = await response.json();
        if (!cancelled) {
          setData(json);
        }
      } catch (err) {
        if (!cancelled) {
          console.error(`Error fetching CMS slot '${slotId}':`, err);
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
  }, [slotId, lang, page, size, enabled, fetchCount]);

  return {
    data,
    items: data?.items ?? [],
    isLoading,
    error,
    refetch,
  };
}

