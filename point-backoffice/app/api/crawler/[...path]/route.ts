/**
 * Server-side proxy to the internal point-intelligence service.
 *
 * Only management endpoints are proxied — /search and /ask are intentionally
 * blocked here. Those endpoints are internal-only and must be called directly
 * by point-backoffice or point-web server-side code with the X-Internal-Key header.
 *
 * Allowed upstream endpoints:
 *   GET  /health
 *   GET  /status
 *   POST /start
 *   POST /stop
 *   GET  /metrics
 */

import { NextRequest, NextResponse } from 'next/server';

const INTELLIGENCE_URL =
  process.env.INTELLIGENCE_INTERNAL_URL || 'http://point-intelligence:8000';

/** Management paths that may be proxied to the browser-facing dashboard. */
const ALLOWED_PATHS = new Set(['health', 'status', 'start', 'reindex', 'stop', 'metrics', 'runs']);

async function proxy(req: NextRequest, { params }: { params: { path: string[] } }) {
  const topLevel = params.path[0];

  if (!ALLOWED_PATHS.has(topLevel)) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  const upstream = params.path.join('/');
  const url = `${INTELLIGENCE_URL}/${upstream}`;

  try {
    const headers: Record<string, string> = {
      'Accept': 'application/json',
    };

    let body: string | undefined;
    if (req.method === 'POST') {
      headers['Content-Type'] = 'application/json';
      try {
        body = await req.text();
      } catch {
        body = '{}';
      }
    }

    const res = await fetch(url, {
      method: req.method,
      headers,
      body,
      cache: 'no-store',
    });

    const contentType = res.headers.get('content-type') || 'application/json';
    const data = await res.arrayBuffer();

    return new NextResponse(data, {
      status: res.status,
      headers: { 'Content-Type': contentType },
    });
  } catch (error) {
    console.error(`Crawler proxy error (${url}):`, error);
    return NextResponse.json(
      { error: 'Crawler service unavailable' },
      { status: 502 },
    );
  }
}

export const GET = proxy;
export const POST = proxy;

