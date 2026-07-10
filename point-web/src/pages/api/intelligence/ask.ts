/**
 * Server-side proxy for the crawler /ask endpoint (local development only).
 *
 * In production, nginx routes POST /api/intelligence/ask directly to
 * point-integration-service (Spring Boot), which then proxies to
 * point-intelligence with the X-Internal-Key header.
 *
 * In local development (no nginx), this Next.js API route bridges the gap by
 * forwarding the request to point-intelligence directly, keeping the
 * INTELLIGENCE_INTERNAL_KEY off the browser.
 *
 * POST /api/intelligence/ask
 * Body: { question: string; k?: number; external?: boolean }
 * Response: { question: string; answer: string; sources: CrawlerSearchResult[] }
 */
import type { NextApiRequest, NextApiResponse } from 'next';

const INTELLIGENCE_URL = process.env.INTELLIGENCE_INTERNAL_URL || 'http://point-intelligence:8000';
const INTELLIGENCE_KEY = process.env.INTELLIGENCE_INTERNAL_KEY || '';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { question, k, external } = req.body ?? {};

  if (!question || typeof question !== 'string' || question.trim().length < 2) {
    return res.status(400).json({ error: 'Question must be at least 2 characters' });
  }

  const body: Record<string, unknown> = { question: question.trim(), k: k ?? 20 };
  if (external !== undefined) body.external = external;

  try {
    const upstream = await fetch(`${INTELLIGENCE_URL}/ask`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'X-Internal-Key': INTELLIGENCE_KEY,
      },
      body: JSON.stringify(body),
    });

    if (!upstream.ok) {
      const text = await upstream.text().catch(() => '');
      return res.status(upstream.status).json({ error: 'Ask failed', detail: text });
    }

    const data = await upstream.json();
    return res.status(200).json(data);
  } catch (err) {
    console.error('[intelligence/ask] proxy error:', err);
    return res.status(502).json({ error: 'Intelligence service unavailable' });
  }
}

