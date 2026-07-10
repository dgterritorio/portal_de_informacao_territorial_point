import { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import type { SavedIndicator } from '@/types/perfil';

async function apiToken() {
  const { getToken } = await import('@/lib/keycloak');
  return getToken();
}

async function apiBase() {
  const { loadRuntimeConfig } = await import('@/lib/runtimeConfig');
  const config = await loadRuntimeConfig();
  return config.apiBaseUrl as string;
}

/**
 * Lightweight hook for managing saved indicators on public pages.
 * Does NOT redirect unauthenticated users — use `usePerfilData` for authenticated-only pages.
 */
export function useSavedIndicators() {
  const { isAuthenticated, isLoading } = useAuth();

  const [savedIndicators, setSavedIndicators] = useState<SavedIndicator[]>([]);
  const [loadingIndicators, setLoadingIndicators] = useState(false);

  useEffect(() => {
    if (isLoading || !isAuthenticated) {
      setSavedIndicators([]);
      return;
    }

    setLoadingIndicators(true);
    (async () => {
      try {
        const [token, base] = await Promise.all([apiToken(), apiBase()]);
        if (!token) return;
        const res = await fetch(`${base}/api/user/profile`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) return;
        const profile = await res.json();
        if (!profile?.dashboardConfig) { setSavedIndicators([]); return; }
        try {
          const parsed = JSON.parse(profile.dashboardConfig);
          if (Array.isArray(parsed?.slots)) {
            setSavedIndicators(
              parsed.slots
                .filter((s: Record<string, unknown>) => s.indicatorId && s.name)
                .map((s: Record<string, unknown>) => ({
                  id: s.id as string,
                  indicatorId: s.indicatorId as number,
                  name: s.name as string,
                }))
            );
          }
        } catch {
          setSavedIndicators([]);
        }
      } catch (e) {
        console.error('Failed to load saved indicators:', e);
      } finally {
        setLoadingIndicators(false);
      }
    })();
  }, [isAuthenticated, isLoading]);

  const persistUpdated = async (updated: SavedIndicator[]) => {
    try {
      const [token, base] = await Promise.all([apiToken(), apiBase()]);
      if (!token) return;
      const newConfig = updated.length > 0
        ? JSON.stringify({ slots: updated, activeSlotId: updated[0].id })
        : null;
      await fetch(`${base}/api/user/profile`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ dashboardConfig: newConfig }),
      });
    } catch (e) {
      console.error('Failed to persist saved indicators:', e);
    }
  };

  const saveIndicator = async (indicatorId: number, name: string) => {
    if (!isAuthenticated) return;
    if (savedIndicators.some(s => s.indicatorId === indicatorId)) return;
    const newSlot: SavedIndicator = {
      id: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}`,
      indicatorId,
      name,
    };
    const updated = [...savedIndicators, newSlot];
    setSavedIndicators(updated);
    await persistUpdated(updated);
  };

  const removeIndicator = async (indicatorId: number) => {
    if (!isAuthenticated) return;
    const updated = savedIndicators.filter(s => s.indicatorId !== indicatorId);
    setSavedIndicators(updated);
    await persistUpdated(updated);
  };

  const isIndicatorSaved = (indicatorId: number): boolean =>
    savedIndicators.some(s => s.indicatorId === indicatorId);

  return {
    isAuthenticated,
    isLoading,
    savedIndicators,
    loadingIndicators,
    saveIndicator,
    removeIndicator,
    isIndicatorSaved,
  };
}
