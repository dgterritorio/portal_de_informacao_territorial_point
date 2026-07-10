-- V71: Fix data integrity issues in cms_slot table.
--
-- 1. Insert missing snig-nav-cards slot (was accidentally deleted or never created).
-- 2. Fix snic-nav-cards: content_type had double-dash 'node--system_nav_card' instead
--    of slash 'node/system_nav_card', and langcode_strategy was 'passthrough' instead
--    of 'pt-pt'. The double-dash caused pathSegment().split("/") to produce a single
--    path segment, resulting in a 404 from Drupal. The 'passthrough' strategy sent
--    filter[langcode]=pt which returns 0 results (Drupal uses pt-pt).

-- 1. Insert missing snig-nav-cards slot with NID range filter (NIDs 2331–2334)
INSERT INTO cms_slot (id, slot_id, label, source_id, content_type, field_mapping,
                      sort_param, filter_published, cache_ttl_seconds,
                      renderer_hint, langcode_strategy, query_filters, enabled)
VALUES (
    'c0000000-0000-0000-0000-000000000001',
    'snig-nav-cards',
    'Cartões de Navegação — SNIG',
    'a0000000-0000-0000-0000-000000000002',
    'node/system_nav_card',
    '{"title": {"source": "attributes.title", "type": "text"}, "description": {"source": "attributes.field_description", "type": "text"}, "href": {"source": "attributes.field_field_href.uri", "type": "url"}, "iconKey": {"source": "attributes.field_icon_key", "type": "pipe-after"}, "isExternal": {"source": "attributes.field_is_external", "type": "boolean"}}'::jsonb,
    'created',
    true,
    86400,
    'card-grid',
    'pt-pt',
    '{"filter[nid-range][group][conjunction]": "AND", "filter[nid-min][condition][path]": "drupal_internal__nid", "filter[nid-min][condition][operator]": ">=", "filter[nid-min][condition][value]": "2331", "filter[nid-min][condition][memberOf]": "nid-range", "filter[nid-max][condition][path]": "drupal_internal__nid", "filter[nid-max][condition][operator]": "<=", "filter[nid-max][condition][value]": "2334", "filter[nid-max][condition][memberOf]": "nid-range"}'::jsonb,
    true
) ON CONFLICT (slot_id) DO NOTHING;

-- 2. Fix snic-nav-cards: correct content_type and langcode_strategy
UPDATE cms_slot
SET content_type = 'node/system_nav_card',
    langcode_strategy = 'pt-pt'
WHERE slot_id = 'snic-nav-cards'
  AND (content_type != 'node/system_nav_card' OR langcode_strategy != 'pt-pt');