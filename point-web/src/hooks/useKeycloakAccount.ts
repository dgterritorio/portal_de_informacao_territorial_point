import { useState, useEffect, useCallback } from 'react';
import { loadRuntimeConfig } from '@/lib/runtimeConfig';
import { getToken } from '@/lib/keycloak';

async function apiBase() {
  const config = await loadRuntimeConfig();
  return config.apiBaseUrl as string;
}

export interface FederatedIdentity {
  identityProvider: string;
  userId: string;
  userName: string;
}

export interface KeycloakAccountProfile {
  username: string;
  email?: string;
  firstName?: string;
  lastName?: string;
  federatedIdentities?: FederatedIdentity[];
  /** Keycloak user attributes map — values are arrays of strings */
  attributes?: Record<string, string[]>;
}

export interface DeviceSession {
  id: string;
  ipAddress: string;
  lastAccess: number; // epoch ms
  os?: string;
  browser?: string;
  current: boolean;
}

export function useKeycloakAccount() {
  const [profile, setProfile] = useState<KeycloakAccountProfile | null>(null);
  const [devices, setDevices] = useState<DeviceSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState<'profile' | 'password' | 'phone' | null>(null);
  const [phoneNumber, setPhoneNumber] = useState<string | null>(null);

  const fetchAccountData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const config = await loadRuntimeConfig();
      const base = `${config.keycloak.url}/realms/${config.keycloak.realm}/account`;
      const token = getToken();
      if (!token) return;

      const headers: HeadersInit = {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      };

      const apiBaseUrl = config.apiBaseUrl as string;
      const [profileRes, devicesRes, pointProfileRes] = await Promise.all([
        fetch(base, { headers }),
        fetch(`${base}/sessions/devices`, { headers }),
        fetch(`${apiBaseUrl}/api/user/profile`, { headers }),
      ]);

      if (profileRes.ok) {
        setProfile(await profileRes.json());
      }

      if (pointProfileRes.ok) {
        const pointProfile = await pointProfileRes.json();
        setPhoneNumber(pointProfile.phoneNumber ?? null);
      }

      if (devicesRes.ok) {
        const data: Array<{ os?: string; browser?: string; sessions?: Array<{ id: string; ipAddress: string; lastAccess: number; current: boolean }> }> = await devicesRes.json();
        const allSessions: DeviceSession[] = [];
        for (const device of data) {
          for (const session of device.sessions ?? []) {
            allSessions.push({
              id: session.id,
              ipAddress: session.ipAddress,
              lastAccess: session.lastAccess * 1000, // Keycloak returns seconds
              os: device.os,
              browser: device.browser,
              current: session.current,
            });
          }
        }
        allSessions.sort((a, b) => b.lastAccess - a.lastAccess);
        setDevices(allSessions);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error loading account data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAccountData();
  }, [fetchAccountData]);

  const updateProfile = async (data: { firstName?: string; lastName?: string; email?: string }) => {
    setSaving(true);
    setSaveSuccess(null);
    try {
      const [base, token] = await Promise.all([apiBase(), Promise.resolve(getToken())]);
      const res = await fetch(`${base}/api/user/profile/identity`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error('Failed to update profile');
      setProfile(prev => (prev ? { ...prev, ...data } : prev));
      setSaveSuccess('profile');
    } finally {
      setSaving(false);
    }
  };

  const updatePassword = async (currentPassword: string, newPassword: string) => {
    setSaving(true);
    setSaveSuccess(null);
    try {
      const [base, token] = await Promise.all([apiBase(), Promise.resolve(getToken())]);
      const res = await fetch(`${base}/api/user/profile/password`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      if (!res.ok) {
        throw new Error(res.status === 400 ? 'wrongPassword' : 'Failed to update password');
      }
      setSaveSuccess('password');
    } finally {
      setSaving(false);
    }
  };

  const removePhone = async () => {
    setSaving(true);
    try {
      const [base, token] = await Promise.all([apiBase(), Promise.resolve(getToken())]);
      const res = await fetch(`${base}/api/user/profile/phone`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Failed to remove phone number');
      setPhoneNumber(null);
      window.dispatchEvent(new CustomEvent('keycloak-phone-updated', { detail: '' }));
    } finally {
      setSaving(false);
    }
  };

  const updatePhone = async (phoneNumber: string): Promise<{ expiresInMinutes: number }> => {
    setSaving(true);
    setSaveSuccess(null);
    try {
      const [base, token] = await Promise.all([apiBase(), Promise.resolve(getToken())]);
      const res = await fetch(`${base}/api/user/profile/phone`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ phoneNumber }),
      });
      if (!res.ok) {
        throw new Error(res.status === 400 ? 'invalidPhone' : 'Failed to initiate phone verification');
      }
      const data = await res.json();
      // Phone is not saved yet — verification via verifyPhoneOtp() is required.
      return { expiresInMinutes: data.expiresInMinutes as number };
    } finally {
      setSaving(false);
    }
  };

  const verifyPhoneOtp = async (pendingPhone: string, code: string): Promise<void> => {
    setSaving(true);
    setSaveSuccess(null);
    try {
      const [base, token] = await Promise.all([apiBase(), Promise.resolve(getToken())]);
      const res = await fetch(`${base}/api/user/profile/phone/verify`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ code }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        const err = new Error((body.error as string) ?? 'VERIFY_FAILED') as Error & {
          attemptsRemaining?: number;
          canRetry?: boolean;
        };
        err.attemptsRemaining = body.attemptsRemaining;
        err.canRetry = body.canRetry;
        throw err;
      }
      // Verification succeeded — commit the pending phone to local state.
      setProfile(prev =>
        prev ? { ...prev, attributes: { ...prev.attributes, phoneNumber: [pendingPhone] } } : prev
      );
      setPhoneNumber(pendingPhone);
      setSaveSuccess('phone');
      window.dispatchEvent(new CustomEvent('keycloak-phone-updated', { detail: pendingPhone }));
    } finally {
      setSaving(false);
    }
  };

  // federatedIdentities may be absent in the API response when the list is empty
  const isLocalUser = profile !== null && (profile.federatedIdentities ?? []).length === 0;

  return {
    profile,
    devices,
    loading,
    error,
    saving,
    saveSuccess,
    isLocalUser,
    updateProfile,
    updatePassword,
    updatePhone,
    verifyPhoneOtp,
    removePhone,
    phoneNumber,
  };
}

