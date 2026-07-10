// =============================================================================
// PoInT Load Testing — Keycloak Authentication Helper
// =============================================================================
// Acquires OAuth2 tokens from Keycloak for authenticated test scenarios.
//
// Usage:
//   import { acquireToken, refreshToken } from '../helpers/auth.js';
//   const token = acquireToken();
// =============================================================================

import { check } from 'k6';
import http from 'k6/http';
import { AUTH } from '../config/env.production.js';

// ---------------------------------------------------------------------------
// Cached token to avoid re-authenticating on every iteration
// ---------------------------------------------------------------------------
let cachedToken = null;
let tokenExpiry = 0; // Unix timestamp in seconds

// ---------------------------------------------------------------------------
// acquireToken — obtains a Keycloak access token via Resource Owner Password
// Credentials grant. Caches the token until 30s before expiry.
// ---------------------------------------------------------------------------
export function acquireToken() {
  const now = Math.floor(Date.now() / 1000);

  // Return cached token if still valid (with 30s safety margin)
  if (cachedToken && now < tokenExpiry - 30) {
    return cachedToken;
  }

  const payload = {
    grant_type: 'password',
    client_id: AUTH.clientId,
    username: AUTH.username,
    password: AUTH.password,
  };

  const params = {
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    tags: { type: 'auth' },
  };

  const res = http.post(AUTH.tokenUrl, payload, params);

  const success = check(res, {
    'token acquired (status 200)': (r) => r.status === 200,
    'token has access_token': (r) => r.json('access_token') !== undefined,
  });

  if (!success) {
    console.error(`Auth failed: ${res.status} — ${res.body}`);
    return null;
  }

  const body = res.json();
  cachedToken = body.access_token;
  // expires_in is in seconds; subtract 30s for safety margin
  tokenExpiry = now + (body.expires_in || 300) - 30;

  console.log(`Token acquired, expires in ${body.expires_in}s`);
  return cachedToken;
}

// ---------------------------------------------------------------------------
// getAuthHeaders — returns headers with Bearer token for authenticated requests
// ---------------------------------------------------------------------------
export function getAuthHeaders() {
  const token = acquireToken();
  if (!token) {
    return {};
  }
  return {
    Authorization: `Bearer ${token}`,
  };
}

// ---------------------------------------------------------------------------
// getAuthParams — returns full k6 params object with auth headers and tags
// ---------------------------------------------------------------------------
export function getAuthParams(tags = {}) {
  return {
    headers: getAuthHeaders(),
    tags: { ...tags, authenticated: 'true' },
  };
}

// ---------------------------------------------------------------------------
// clearTokenCache — force re-authentication on next call
// ---------------------------------------------------------------------------
export function clearTokenCache() {
  cachedToken = null;
  tokenExpiry = 0;
}
