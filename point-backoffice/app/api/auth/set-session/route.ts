/**
 * POST   /backoffice/api/auth/set-session  — stamps the bo_session HttpOnly cookie
 * DELETE /backoffice/api/auth/set-session  — clears the cookie on logout
 *
 * The cookie is read by nginx's auth_request subrequest (via the validate route)
 * to gate access to /grafana and /umami without requiring a Bearer header in the browser.
 */

import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';

const COOKIE_NAME = 'bo_session';
const IS_PROD = process.env.NODE_ENV === 'production';

export async function POST(req: NextRequest) {
  let body: { token?: unknown };

  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const { token } = body;

  if (!token || typeof token !== 'string') {
    return NextResponse.json({ error: 'Missing or invalid token' }, { status: 400 });
  }

  const cookieStore = cookies();
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: IS_PROD,
    sameSite: 'lax',
    path: '/',
    // Matches the default Keycloak access-token lifetime (1 hour).
    // AuthContext refreshes the token before expiry and will call this endpoint again.
    maxAge: 60 * 60,
  });

  return NextResponse.json({ ok: true });
}

export async function DELETE() {
  const cookieStore = cookies();
  cookieStore.delete(COOKIE_NAME);
  return NextResponse.json({ ok: true });
}

