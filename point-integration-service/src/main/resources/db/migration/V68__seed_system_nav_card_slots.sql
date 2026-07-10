-- V68: Seed CMS slots for system_nav_card content type from DGT Drupal.
--
-- Each information system (SNIG, SNIC, SNIT, SMOS, BNDC, InterGeoPT) gets its own
-- slot that consumes node/system_nav_card from the public DGT Drupal instance.
--
-- The DGT source (a0000000-0000-0000-0000-000000000002) was created in V41.
--
-- Field mapping (verified against https://www.dgterritorio.gov.pt/jsonapi/node/system_nav_card):
--   attributes.title                → title       (text)
--   attributes.field_description    → description (text)
--   attributes.field_field_href.uri → href        (url)   — Link field, nested .uri path
--   attributes.field_icon_key       → iconKey     (pipe-after) — Drupal stores "key|label"
--   attributes.field_is_external    → isExternal  (boolean)
--
-- langcode_strategy = 'pt-pt': DGT content uses langcode=pt-pt, so we pin the filter
-- to that value. Using 'passthrough' would send filter[langcode]=pt which returns 0 results.
--
-- NOTE: query_filters is empty for now. The Drupal system_nav_card content type does not
-- yet have a field_sistema field to discriminate cards by system. Once that field is added
-- in Drupal, a follow-up migration should add e.g. {"filter[field_sistema]": "snig"} to
-- each slot's query_filters. Without per-system filtering, each slot returns ALL cards for
-- ALL systems — which is acceptable for initial testing but must be refined before production.

-- Slot: SNIG nav cards
INSERT INTO cms_slot (id, slot_id, label, source_id, content_type, field_mapping,
                      sort_param, filter_published, cache_ttl_seconds,
                      renderer_hint, langcode_strategy, enabled)
VALUES (
    'c0000000-0000-0000-0000-000000000001',
    'snig-nav-cards',
    'Cartões de Navegação — SNIG',
    'a0000000-0000-0000-0000-000000000002',
    'node/system_nav_card',
    '{
        "title":       { "source": "attributes.title",                "type": "text"       },
        "description": { "source": "attributes.field_description",    "type": "text"       },
        "href":        { "source": "attributes.field_field_href.uri", "type": "url"        },
        "iconKey":     { "source": "attributes.field_icon_key",       "type": "pipe-after" },
        "isExternal":  { "source": "attributes.field_is_external",   "type": "boolean"    }
    }'::jsonb,
    'created',
    true,
    86400,
    'card-grid',
    'pt-pt',
    true
) ON CONFLICT (slot_id) DO NOTHING;

-- Slot: SNIC nav cards
INSERT INTO cms_slot (id, slot_id, label, source_id, content_type, field_mapping,
                      sort_param, filter_published, cache_ttl_seconds,
                      renderer_hint, langcode_strategy, enabled)
VALUES (
    'c0000000-0000-0000-0000-000000000002',
    'snic-nav-cards',
    'Cartões de Navegação — SNIC',
    'a0000000-0000-0000-0000-000000000002',
    'node/system_nav_card',
    '{
        "title":       { "source": "attributes.title",                "type": "text"       },
        "description": { "source": "attributes.field_description",    "type": "text"       },
        "href":        { "source": "attributes.field_field_href.uri", "type": "url"        },
        "iconKey":     { "source": "attributes.field_icon_key",       "type": "pipe-after" },
        "isExternal":  { "source": "attributes.field_is_external",   "type": "boolean"    }
    }'::jsonb,
    'created',
    true,
    86400,
    'card-grid',
    'pt-pt',
    true
) ON CONFLICT (slot_id) DO NOTHING;

-- Slot: SNIT nav cards
INSERT INTO cms_slot (id, slot_id, label, source_id, content_type, field_mapping,
                      sort_param, filter_published, cache_ttl_seconds,
                      renderer_hint, langcode_strategy, enabled)
VALUES (
    'c0000000-0000-0000-0000-000000000003',
    'snit-nav-cards',
    'Cartões de Navegação — SNIT',
    'a0000000-0000-0000-0000-000000000002',
    'node/system_nav_card',
    '{
        "title":       { "source": "attributes.title",                "type": "text"       },
        "description": { "source": "attributes.field_description",    "type": "text"       },
        "href":        { "source": "attributes.field_field_href.uri", "type": "url"        },
        "iconKey":     { "source": "attributes.field_icon_key",       "type": "pipe-after" },
        "isExternal":  { "source": "attributes.field_is_external",   "type": "boolean"    }
    }'::jsonb,
    'created',
    true,
    86400,
    'card-grid',
    'pt-pt',
    true
) ON CONFLICT (slot_id) DO NOTHING;

-- Slot: SMOS nav cards
INSERT INTO cms_slot (id, slot_id, label, source_id, content_type, field_mapping,
                      sort_param, filter_published, cache_ttl_seconds,
                      renderer_hint, langcode_strategy, enabled)
VALUES (
    'c0000000-0000-0000-0000-000000000004',
    'smos-nav-cards',
    'Cartões de Navegação — SMOS',
    'a0000000-0000-0000-0000-000000000002',
    'node/system_nav_card',
    '{
        "title":       { "source": "attributes.title",                "type": "text"       },
        "description": { "source": "attributes.field_description",    "type": "text"       },
        "href":        { "source": "attributes.field_field_href.uri", "type": "url"        },
        "iconKey":     { "source": "attributes.field_icon_key",       "type": "pipe-after" },
        "isExternal":  { "source": "attributes.field_is_external",   "type": "boolean"    }
    }'::jsonb,
    'created',
    true,
    86400,
    'card-grid',
    'pt-pt',
    true
) ON CONFLICT (slot_id) DO NOTHING;

-- Slot: BNDC nav cards
INSERT INTO cms_slot (id, slot_id, label, source_id, content_type, field_mapping,
                      sort_param, filter_published, cache_ttl_seconds,
                      renderer_hint, langcode_strategy, enabled)
VALUES (
    'c0000000-0000-0000-0000-000000000005',
    'bndc-nav-cards',
    'Cartões de Navegação — BNDC',
    'a0000000-0000-0000-0000-000000000002',
    'node/system_nav_card',
    '{
        "title":       { "source": "attributes.title",                "type": "text"       },
        "description": { "source": "attributes.field_description",    "type": "text"       },
        "href":        { "source": "attributes.field_field_href.uri", "type": "url"        },
        "iconKey":     { "source": "attributes.field_icon_key",       "type": "pipe-after" },
        "isExternal":  { "source": "attributes.field_is_external",   "type": "boolean"    }
    }'::jsonb,
    'created',
    true,
    86400,
    'card-grid',
    'pt-pt',
    true
) ON CONFLICT (slot_id) DO NOTHING;

-- Slot: InterGeoPT nav cards
INSERT INTO cms_slot (id, slot_id, label, source_id, content_type, field_mapping,
                      sort_param, filter_published, cache_ttl_seconds,
                      renderer_hint, langcode_strategy, enabled)
VALUES (
    'c0000000-0000-0000-0000-000000000006',
    'intergeopt-nav-cards',
    'Cartões de Navegação — InterGeoPT',
    'a0000000-0000-0000-0000-000000000002',
    'node/system_nav_card',
    '{
        "title":       { "source": "attributes.title",                "type": "text"       },
        "description": { "source": "attributes.field_description",    "type": "text"       },
        "href":        { "source": "attributes.field_field_href.uri", "type": "url"        },
        "iconKey":     { "source": "attributes.field_icon_key",       "type": "pipe-after" },
        "isExternal":  { "source": "attributes.field_is_external",   "type": "boolean"    }
    }'::jsonb,
    'created',
    true,
    86400,
    'card-grid',
    'pt-pt',
    true
) ON CONFLICT (slot_id) DO NOTHING;