-- V42: CMS slot for DGT node/indicador (Observatório statistics)
--
-- node--indicador field mapping (live DGT JSON:API):
--   attributes.title                   → label  (indicator code, e.g. "PU", "PP", "PDM")
--   attributes.field_valor_do_indicador → value  (integer count, serialised as text)
--
-- langcode_strategy = 'pt-pt': content is tagged langcode=pt-pt.
-- cache_ttl_seconds = 3600: indicator counts change infrequently.

INSERT INTO cms_slot (id, slot_id, label, source_id, content_type, field_mapping,
                      sort_param, filter_published, cache_ttl_seconds,
                      renderer_hint, langcode_strategy, enabled)
VALUES (
    'b0000000-0000-0000-0000-000000000006',
    'dgt-indicadores',
    'Indicadores DGT',
    'a0000000-0000-0000-0000-000000000002',
    'node/indicador',
    '{
        "label": { "source": "attributes.title",                    "type": "text" },
        "value": { "source": "attributes.field_valor_do_indicador",  "type": "text" }
    }'::jsonb,
    'created',
    true,
    3600,
    'stat-cards',
    'pt-pt',
    true
) ON CONFLICT (slot_id) DO NOTHING;

