/**
 * Server-side proxy for the crawler /search endpoint.
 *
 * Keeps INTELLIGENCE_INTERNAL_KEY off the browser and ensures the request
 * originates from inside the cluster where point-intelligence is reachable.
 *
 * GET /api/intelligence?q=<query>[&k=<int>][&external=<bool>]
 */
import type { NextApiRequest, NextApiResponse } from 'next';

const INTELLIGENCE_URL = process.env.INTELLIGENCE_INTERNAL_URL || 'http://point-intelligence:8000';
const INTELLIGENCE_KEY = process.env.INTELLIGENCE_INTERNAL_KEY || '';

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { q, k, external } = req.query;

  if (!q || typeof q !== 'string' || q.trim().length < 2) {
    return res.status(400).json({ error: 'Query must be at least 2 characters' });
  }

  const params = new URLSearchParams({ q: q.trim() });
  if (k && typeof k === 'string') params.append('k', k);
  if (external !== undefined && typeof external === 'string') params.append('external', external);

  try {
    const upstream = await fetch(`${INTELLIGENCE_URL}/search?${params}`, {
      headers: {
        'Accept': 'application/json',
        'X-Internal-Key': INTELLIGENCE_KEY,
      },
    });

    if (!upstream.ok) {
      return res.status(upstream.status).json({ error: 'Crawler search failed' });
    }

    const data = await upstream.json();
    return res.status(200).json(Array.isArray(data) ? data : []);
  } catch (err) {
    console.error('[intelligence] proxy error:', err);
    return res.status(502).json({ error: 'Crawler service unavailable' });
  }
}

