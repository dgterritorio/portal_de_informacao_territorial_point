import { describe, it, expect, vi, beforeEach } from 'vitest';
import handler from '@/pages/api/messages/[locale]';
import type { NextApiRequest, NextApiResponse } from 'next';

function createMockRes() {
  const res: Partial<NextApiResponse> = {};
  res.status = vi.fn().mockReturnValue(res);
  res.json = vi.fn().mockReturnValue(res);
  return res as NextApiResponse & { status: ReturnType<typeof vi.fn>; json: ReturnType<typeof vi.fn> };
}

describe('GET /api/messages/[locale]', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns the static pt catalog for a known locale', async () => {
    const req = { query: { locale: 'pt' } } as unknown as NextApiRequest;
    const res = createMockRes();

    await handler(req, res);

    expect(res.status).toHaveBeenCalledWith(200);
    const [[payload]] = (res.json as ReturnType<typeof vi.fn>).mock.calls;
    expect(payload).toHaveProperty('common');
    expect(payload).toHaveProperty('header');
    expect(payload.footer).toHaveProperty('title');
  });

  it('returns 404 for an unknown locale', async () => {
    const req = { query: { locale: 'fr' } } as unknown as NextApiRequest;
    const res = createMockRes();

    await handler(req, res);

    expect(res.status).toHaveBeenCalledWith(404);
    expect(res.json).toHaveBeenCalledWith({ error: 'Unknown locale' });
  });

  it('returns 405 for non-GET methods', async () => {
    const req = { query: { locale: 'pt' }, method: 'POST' } as unknown as NextApiRequest;
    const res = createMockRes();

    await handler(req, res);

    expect(res.status).toHaveBeenCalledWith(405);
  });
});
