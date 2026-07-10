import { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { useAuth } from '@/contexts/AuthContext';
import type { MapBookmark, Message, SavedIndicator, UserProfile } from '@/types/perfil';

async function apiToken() {
  const { getToken } = await import('@/lib/keycloak');
  return getToken();
}

async function apiBase() {
  const { loadRuntimeConfig } = await import('@/lib/runtimeConfig');
  const config = await loadRuntimeConfig();
  return config.apiBaseUrl as string;
}

export function usePerfilData() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading } = useAuth();

  // ── User profile ────────────────────────────────────────────────────────────
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [savingLanguage, setSavingLanguage] = useState(false);

  useEffect(() => {
    if (!isLoading && !isAuthenticated) router.push('/');
  }, [isAuthenticated, isLoading, router]);

  useEffect(() => {
    if (!isAuthenticated) return;
    (async () => {
      try {
        const [token, base] = await Promise.all([apiToken(), apiBase()]);
        if (!token) return;
        const res = await fetch(`${base}/api/user/profile`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) setUserProfile(await res.json());
      } catch (e) {
        console.error('Failed to load user profile:', e);
      } finally {
        setLoadingProfile(false);
      }
    })();
  }, [isAuthenticated]);

  const handleLanguageChange = async (lang: string) => {
    setSavingLanguage(true);
    try {
      const [token, base] = await Promise.all([apiToken(), apiBase()]);
      if (!token) return;
      const res = await fetch(`${base}/api/user/profile`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ preferredLanguage: lang }),
      });
      if (res.ok) {
        setUserProfile(await res.json());
        router.push(router.pathname, router.asPath, { locale: lang });
      }
    } catch (e) {
      console.error('Failed to update language:', e);
    } finally {
      setSavingLanguage(false);
    }
  };

  // ── Messages ────────────────────────────────────────────────────────────────
  const [messages, setMessages] = useState<Message[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(true);
  const [selectedMessage, setSelectedMessage] = useState<Message | null>(null);

  useEffect(() => {
    if (!isAuthenticated) return;
    (async () => {
      try {
        const [token, base] = await Promise.all([apiToken(), apiBase()]);
        if (!token) return;
        const res = await fetch(`${base}/api/user/messages?limit=100&unreadOnly=false`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) setMessages(await res.json());
      } catch (e) {
        console.error('Failed to load messages:', e);
      } finally {
        setLoadingMessages(false);
      }
    })();
  }, [isAuthenticated]);

  const markAsRead = async (messageId: number) => {
    try {
      const [token, base] = await Promise.all([apiToken(), apiBase()]);
      if (!token) return;
      const res = await fetch(`${base}/api/user/messages/${messageId}/read`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok)
        setMessages(msgs => msgs.map(m => m.id === messageId ? { ...m, isRead: true, readAt: new Date().toISOString() } : m));
    } catch (e) { console.error('Failed to mark message as read:', e); }
  };

  const markAllAsRead = async () => {
    try {
      const [token, base] = await Promise.all([apiToken(), apiBase()]);
      if (!token) return;
      const res = await fetch(`${base}/api/user/messages/mark-all-read`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        setMessages(msgs => msgs.map(m => ({ ...m, isRead: true, readAt: new Date().toISOString() })));
        setSelectedMessage(prev => prev ? { ...prev, isRead: true } : null);
      }
    } catch (e) { console.error('Failed to mark all as read:', e); }
  };

  const handleMessageClick = (message: Message) => {
    setSelectedMessage(message);
    if (!message.isRead) markAsRead(message.id);
  };

  // ── Map bookmarks ───────────────────────────────────────────────────────────
  const [mapBookmarks, setMapBookmarks] = useState<MapBookmark[]>([]);

  useEffect(() => {
    try {
      const stored = localStorage.getItem('point_map_bookmarks');
      if (stored) setMapBookmarks(JSON.parse(stored));
    } catch { /* ignore */ }
  }, []);

  const buildMapUrl = (b: MapBookmark): string => {
    const p = new URLSearchParams();
    if (b.extent) p.set('bExtent', b.extent);
    if (b.wmsUrl) p.set('bWmsUrl', b.wmsUrl);
    if (b.wmsLayerName) p.set('bWmsLayer', b.wmsLayerName);
    if (b.wmsStyle) p.set('bWmsStyle', b.wmsStyle);
    const qs = p.toString();
    return qs ? `/mapa?${qs}` : '/mapa';
  };

  const deleteBookmark = (id: string) => {
    const updated = mapBookmarks.filter(b => b.id !== id);
    setMapBookmarks(updated);
    try { localStorage.setItem('point_map_bookmarks', JSON.stringify(updated)); } catch { /* ignore */ }
  };

  // ── Saved indicators ────────────────────────────────────────────────────────
  const [savedIndicators, setSavedIndicators] = useState<SavedIndicator[]>([]);

  useEffect(() => {
    if (!userProfile?.dashboardConfig) { setSavedIndicators([]); return; }
    try {
      const parsed = JSON.parse(userProfile.dashboardConfig);
      if (Array.isArray(parsed?.slots))
        setSavedIndicators(parsed.slots.filter((s: any) => s.indicatorId && s.name)
          .map((s: any) => ({ id: s.id, indicatorId: s.indicatorId, name: s.name })));
    } catch { setSavedIndicators([]); }
  }, [userProfile]);

  const removeIndicator = async (indicatorId: number) => {
    const updated = savedIndicators.filter(s => s.indicatorId !== indicatorId);
    setSavedIndicators(updated);
    try {
      const [token, base] = await Promise.all([apiToken(), apiBase()]);
      if (!token) return;
      const newConfig = updated.length > 0
        ? JSON.stringify({ slots: updated, activeSlotId: updated[0].id }) : null;
      await fetch(`${base}/api/user/profile`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ dashboardConfig: newConfig }),
      });
    } catch (e) { console.error('Failed to remove indicator:', e); }
  };

  const saveIndicator = async (indicatorId: number, name: string) => {
    if (savedIndicators.some(s => s.indicatorId === indicatorId)) return;
    const newSlot: SavedIndicator = {
      id: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}`,
      indicatorId,
      name,
    };
    const updated = [...savedIndicators, newSlot];
    setSavedIndicators(updated);
    try {
      const [token, base] = await Promise.all([apiToken(), apiBase()]);
      if (!token) return;
      const newConfig = JSON.stringify({ slots: updated, activeSlotId: updated[0].id });
      await fetch(`${base}/api/user/profile`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ dashboardConfig: newConfig }),
      });
    } catch (e) { console.error('Failed to save indicator:', e); }
  };

  return {
    user, isAuthenticated, isLoading,
    userProfile, loadingProfile, savingLanguage, handleLanguageChange,
    messages, loadingMessages, selectedMessage, handleMessageClick, markAllAsRead,
    mapBookmarks, buildMapUrl, deleteBookmark,
    savedIndicators, saveIndicator, removeIndicator,
  };
}

