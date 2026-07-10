/**
 * Fetches and caches the current i18n string overrides from the integration
 * service (`GET /api/translations`), so `getI18nProps` can merge them on top
 * of the static message catalogs at request time.
 *
 * Caching matters here: most point-web pages use `getServerSideProps`, so
 * without a cache this would mean one extra HTTP round-trip per page view.
 * A short in-memory TTL (mirroring `runtimeConfig.ts`) keeps that to roughly
 * one fetch per minute per server instance, with a short, acceptable
 * staleness window after an admin saves an edit.
 *
 * Any failure (missing config, network error, timeout, non-OK response)
 * yields an empty override set — point-web always falls back to the static
 * catalogs, the same pattern used for the help page in `ajuda.tsx`.
 */

const CACHE_TTL_MS = 60_000;
const FETCH_TIMEOUT_MS = 2_000;

type RawOverrides = Record<string, Record<string, unknown>>;

let cachedOverrides: RawOverrides | null = null;
let cachedAt = 0;
let inFlight: Promise<RawOverrides> | null = null;

async function fetchOverrides(): Promise<RawOverrides> {
  const apiBaseUrl = process.env.INTERNAL_API_URL || process.env.NEXT_PUBLIC_API_BASE_URL;
  if (!apiBaseUrl) {
    return {};
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const response = await fetch(`${apiBaseUrl}/api/translations`, { signal: controller.signal });
    if (!response.ok) {
      console.warn('[translationOverrides] API returned non-OK status:', response.status);
      return {};
    }
    return await response.json();
  } catch (err) {
    console.error('[translationOverrides] Failed to fetch overrides:', (err as Error).message);
    return {};
  } finally {
    clearTimeout(timeoutId);
  }
}

async function getCurrentOverrides(): Promise<RawOverrides> {
  const now = Date.now();
  if (cachedOverrides && now - cachedAt < CACHE_TTL_MS) {
    return cachedOverrides;
  }
  if (!inFlight) {
    inFlight = fetchOverrides().finally(() => {
      inFlight = null;
    });
  }
  const overrides = await inFlight;
  cachedOverrides = overrides;
  cachedAt = now;
  return overrides;
}

/**
 * Returns the override messages for a single locale, keyed by namespace —
 * ready to be passed straight into `mergeMessages` as the "incoming" side.
 */
export async function getTranslationOverridesForLocale(locale: string): Promise<Record<string, unknown>> {
  const overrides = await getCurrentOverrides();
  const result: Record<string, unknown> = {};
  for (const [namespace, content] of Object.entries(overrides)) {
    const localeContent = (content as Record<string, unknown> | undefined)?.[locale];
    if (localeContent && typeof localeContent === 'object') {
      result[namespace] = localeContent;
    }
  }
  return result;
}

/** Resets the in-memory cache. Used by tests; safe to call in production too. */
export function clearTranslationOverridesCache(): void {
  cachedOverrides = null;
  cachedAt = 0;
  inFlight = null;
}
