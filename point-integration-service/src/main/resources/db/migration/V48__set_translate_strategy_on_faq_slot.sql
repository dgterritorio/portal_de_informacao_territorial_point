-- V48: Enable automatic EN translation for the 'faq' CMS slot.
--
-- The slot currently has langcode_strategy = 'pt-pt', which fetches Portuguese FAQ
-- content from dgterritorio.gov.pt and returns it as-is for all locales.
--
-- Changing to 'translate:pt-pt' tells GenericCmsService to:
--   1. Always fetch from Drupal with filter[langcode]=pt-pt (source language unchanged).
--   2. Translate the result to the requested language via TranslationPort (DeepL)
--      when lang != 'pt'.
--   3. Cache the translated response under the lang-specific key.
--
-- Translatable fields (question: text, answer: html, category: text) will all be
-- sent to DeepL in a single batch call per request.
-- The cache_ttl_seconds is lowered to 1800 (30 min) to reduce the window during
-- which a stale empty response could be served (see: do-not-cache-empty-responses fix).
UPDATE cms_slot
SET
    langcode_strategy = 'translate:pt-pt',
    cache_ttl_seconds = 1800
WHERE slot_id = 'faq';

