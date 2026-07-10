import { useState, useEffect, useCallback } from 'react';
import { loadRuntimeConfig } from '@/lib/runtimeConfig';

export interface InfoSystem {
  id: string;
  slug: string;
  acronym: string;
  fullName: string;
  menuDescription: string | null;
  menuOrder: number;
  menuEnabled: boolean;
  pageEnabled: boolean;
}

export interface UseInfoSystemsResult {
  systems: InfoSystem[];
  isLoading: boolean;
  error: string | null;
  refetch: () => void;
}

/**
 * React hook for fetching menu-enabled info systems ordered by menuOrder.
 *
 * Usage:
 *   const { systems, isLoading, error } = useInfoSystems();
 */
export function useInfoSystems(): UseInfoSystemsResult {
  const [systems, setSystems] = useState<InfoSystem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [fetchCount, setFetchCount] = useState(0);

  const refetch = useCallback(() => setFetchCount((c) => c + 1), []);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setError(null);

    (async () => {
      try {
        const config = await loadRuntimeConfig();
        const url = `${config.apiBaseUrl}/api/info-systems`;
        const response = await fetch(url);

        if (!response.ok) {
          throw new Error(`Info systems fetch failed: ${response.status}`);
        }

        const json: InfoSystem[] = await response.json();
        if (!cancelled) {
          setSystems(json);
        }
      } catch (err) {
        if (!cancelled) {
          console.error('Error fetching info systems:', err);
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

  return { systems, isLoading, error, refetch };
}