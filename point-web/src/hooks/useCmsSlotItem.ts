import { useState, useEffect, useCallback } from 'react';
import { loadRuntimeConfig } from '@/lib/runtimeConfig';
import { CmsContentItem } from '@/hooks/useCmsSlot';

interface UseCmsSlotItemOptions {
  /** Slot identifier, e.g. "dgt-quem-somos-biografias" */
  slotId: string;
  /** Drupal item UUID */
  itemId: string;
  /** Language code, defaults to "pt" */
  lang?: string;
  /** Whether to fetch immediately, defaults to true */
  enabled?: boolean;
}

interface UseCmsSlotItemResult {
  item: CmsContentItem | null;
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
}

/**
 * React hook for fetching a single CMS content item by slot and item ID.
 *
 * Usage:
 *   const { item, isLoading, error } = useCmsSlotItem({ slotId: 'my-slot', itemId: 'abc-123' });
 */
export function useCmsSlotItem({
  slotId,
  itemId,
  lang = 'pt',
  enabled = true,
}: UseCmsSlotItemOptions): UseCmsSlotItemResult {
  const [item, setItem] = useState<CmsContentItem | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [fetchCount, setFetchCount] = useState(0);

  const refetch = useCallback(() => setFetchCount((c) => c + 1), []);

  useEffect(() => {
    if (!enabled || !slotId || !itemId) {
      setIsLoading(false);
      return;
    }

    let cancelled = false;
    setItem(null);
    setIsLoading(true);
    setError(null);

    (async () => {
      try {
        const config = await loadRuntimeConfig();
        const params = new URLSearchParams({ lang });
        const url = `${config.apiBaseUrl}/api/cms/content/${slotId}/${itemId}?${params}`;
        const response = await fetch(url);

        if (!response.ok) {
          throw new Error(`CMS slot item fetch failed: ${response.status}`);
        }

        const json: CmsContentItem = await response.json();
        if (!cancelled) {
          setItem(json);
        }
      } catch (err) {
        if (!cancelled) {
          console.error(`Error fetching CMS slot item '${slotId}/${itemId}':`, err);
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
  }, [slotId, itemId, lang, enabled, fetchCount]);

  return { item, isLoading, error, refetch };
}
