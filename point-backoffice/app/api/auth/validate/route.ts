/**
 * GET /backoffice/api/auth/validate
 *
 * Internal endpoint consumed by nginx's `auth_request` directive.
 * Reads the `bo_session` HttpOnly cookie (set after Keycloak login) and
 * validates it against Keycloak's userinfo endpoint.
 *
 * Returns:
 *   200 — cookie present and token accepted by Keycloak
 *   401 — cookie missing or token rejected
 *
 * Environment variables (optional overrides):
 *   KEYCLOAK_INTERNAL_URL  e.g. http://point-auth-server:8080  (default)
 *   KEYCLOAK_REALM         e.g. point-backoffice               (default)
 */

import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

const KEYCLOAK_INTERNAL_URL =
  process.env.KEYCLOAK_INTERNAL_URL ?? 'http://point-auth-server:8080';
const KEYCLOAK_REALM = process.env.KEYCLOAK_REALM ?? 'point-backoffice';
const USERINFO_URL = `${KEYCLOAK_INTERNAL_URL}/auth/realms/${KEYCLOAK_REALM}/protocol/openid-connect/userinfo`;

export async function GET() {
  const cookieStore = cookies();
  const token = cookieStore.get('bo_session')?.value;

  if (!token) {
    return new NextResponse(null, { status: 401 });
  }

  try {
    const res = await fetch(USERINFO_URL, {
      headers: { Authorization: `Bearer ${token}` },
      cache: 'no-store',
    });

    if (res.ok) {
      return new NextResponse(null, { status: 200 });
    }

    return new NextResponse(null, { status: 401 });
  } catch (err) {
    console.error('[auth/validate] Keycloak userinfo check failed:', err);
    return new NextResponse(null, { status: 401 });
  }
}

