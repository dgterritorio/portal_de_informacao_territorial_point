import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  getTranslationOverridesForLocale,
  clearTranslationOverridesCache,
} from '@/lib/translationOverrides';

const ORIGINAL_ENV = { ...process.env };

describe('translationOverrides', () => {
  beforeEach(() => {
    clearTranslationOverridesCache();
    process.env.INTERNAL_API_URL = 'http://integration-service.test';
    vi.stubGlobal('fetch', vi.fn());
  });

  afterEach(() => {
    process.env = { ...ORIGINAL_ENV };
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it('extracts the requested locale subtree from each namespace', async () => {
    (fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: async () => ({
        header: { pt: { title: 'Título' }, en: { title: 'Title' } },
        footer: { pt: { about: 'Sobre' }, en: { about: 'About' } },
      }),
    });

    const pt = await getTranslationOverridesForLocale('pt');
    expect(pt).toEqual({ header: { title: 'Título' }, footer: { about: 'Sobre' } });

    const en = await getTranslationOverridesForLocale('en');
    expect(en).toEqual({ header: { title: 'Title' }, footer: { about: 'About' } });
  });

  it('returns an empty object when the API responds with a non-OK status', async () => {
    (fetch as ReturnType<typeof vi.fn>).mockResolvedValue({ ok: false, status: 500 });

    expect(await getTranslationOverridesForLocale('pt')).toEqual({});
  });

  it('returns an empty object when the fetch throws (e.g. network error or timeout)', async () => {
    (fetch as ReturnType<typeof vi.fn>).mockRejectedValue(new Error('network down'));

    expect(await getTranslationOverridesForLocale('pt')).toEqual({});
  });

  it('returns an empty object when no API base URL is configured', async () => {
    delete process.env.INTERNAL_API_URL;
    delete process.env.NEXT_PUBLIC_API_BASE_URL;

    expect(await getTranslationOverridesForLocale('pt')).toEqual({});
    expect(fetch).not.toHaveBeenCalled();
  });

  it('caches the response and only calls fetch once for repeated calls within the TTL', async () => {
    (fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: async () => ({ header: { pt: { title: 'Título' }, en: { title: 'Title' } } }),
    });

    await getTranslationOverridesForLocale('pt');
    await getTranslationOverridesForLocale('pt');
    await getTranslationOverridesForLocale('en');

    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('refetches after the cache entry expires', async () => {
    vi.useFakeTimers();
    (fetch as ReturnType<typeof vi.fn>).mockResolvedValue({
      ok: true,
      json: async () => ({ header: { pt: { title: 'Título' }, en: { title: 'Title' } } }),
    });

    await getTranslationOverridesForLocale('pt');
    vi.advanceTimersByTime(61_000);
    await getTranslationOverridesForLocale('pt');

    expect(fetch).toHaveBeenCalledTimes(2);
  });
});
