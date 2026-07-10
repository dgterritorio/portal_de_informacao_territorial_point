-- V44: Redirect the existing 'faq' CMS slot from the legacy PoInT source
--      (node/faq, internal) to the public DGT Drupal instance.
--
-- Source: node/pergunta_frequente on dgterritorio.gov.pt (source seeded in V41)
--
-- Field mapping (from live JSON:API inspection):
--   attributes.title            → question  (plain text — the question)
--   attributes.body.processed   → answer    (sanitised HTML — the answer body)
--   attributes.field_subtema    → category  (plain text — thematic grouping)
--
-- sort=field_ordenacao keeps Drupal's explicit ordering; NULLs sort first.
-- langcode_strategy = 'pt-pt' matches the content language tag used by DGT.

UPDATE cms_slot
SET
    source_id         = 'a0000000-0000-0000-0000-000000000002',
    content_type      = 'node/pergunta_frequente',
    field_mapping     = '{
        "question": { "source": "attributes.title",           "type": "text" },
        "answer":   { "source": "attributes.body.processed",  "type": "html" },
        "category": { "source": "attributes.field_subtema",   "type": "text" }
    }'::jsonb,
    sort_param        = 'field_ordenacao',
    langcode_strategy = 'pt-pt',
    filter_published  = true,
    cache_ttl_seconds = 3600
WHERE slot_id = 'faq';

