import type { NextApiRequest, NextApiResponse } from 'next';
import { locales, type Locale } from '@/i18n';
import { getMessages } from '@/lib/i18n';

/**
 * Returns the static i18n message catalog for a locale, exactly as shipped
 * to the browser (no overrides merged in). Consumed by the backoffice
 * translation editor to show the current base text beside each override
 * field — the override mechanism itself lives in `getI18nProps`.
 */
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method && req.method !== 'GET') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const { locale } = req.query;
  if (typeof locale !== 'string' || !locales.includes(locale as Locale)) {
    res.status(404).json({ error: 'Unknown locale' });
    return;
  }

  try {
    const messages = await getMessages(locale);
    res.status(200).json(messages);
  } catch (err) {
    console.error('[api/messages] Failed to load messages:', (err as Error).message);
    res.status(500).json({ error: 'Failed to load messages' });
  }
}
