-- Seed: default Drupal CMS source and initial content slots
-- The base_url uses the Docker-internal hostname; override via CMS admin UI for other environments.

INSERT INTO cms_source (id, name, type, base_url, auth_type, enabled)
VALUES (
    'a0000000-0000-0000-0000-000000000001',
    'DGT Drupal',
    'DRUPAL_JSONAPI',
    'http://point-drupal/jsonapi',
    'NONE',
    true
) ON CONFLICT (id) DO NOTHING;

-- Slot: FAQ (accordion)
INSERT INTO cms_slot (id, slot_id, label, source_id, content_type, field_mapping, sort_param, filter_published, cache_ttl_seconds, renderer_hint, enabled)
VALUES (
    'b0000000-0000-0000-0000-000000000001',
    'faq',
    'Perguntas Frequentes',
    'a0000000-0000-0000-0000-000000000001',
    'node/faq',
    '{
        "question": { "source": "attributes.title", "type": "text" },
        "answer":   { "source": "attributes.field_answer.value", "type": "html" }
    }'::jsonb,
    'field_weight',
    true,
    300,
    'accordion',
    true
) ON CONFLICT (slot_id) DO NOTHING;

-- Slot: News (news-list)
INSERT INTO cms_slot (id, slot_id, label, source_id, content_type, field_mapping, sort_param, filter_published, cache_ttl_seconds, renderer_hint, enabled)
VALUES (
    'b0000000-0000-0000-0000-000000000002',
    'news',
    'Notícias',
    'a0000000-0000-0000-0000-000000000001',
    'node/news',
    '{
        "title":     { "source": "attributes.title", "type": "text" },
        "summary":   { "source": "attributes.field_summary.value", "type": "text" },
        "body":      { "source": "attributes.body.value", "type": "html" },
        "image":     { "source": "relationships.field_image", "type": "image" },
        "date":      { "source": "attributes.created", "type": "datetime" }
    }'::jsonb,
    '-created',
    true,
    300,
    'news-list',
    true
) ON CONFLICT (slot_id) DO NOTHING;

-- Slot: Homepage Stats (stat-cards)
INSERT INTO cms_slot (id, slot_id, label, source_id, content_type, field_mapping, sort_param, filter_published, cache_ttl_seconds, renderer_hint, enabled)
VALUES (
    'b0000000-0000-0000-0000-000000000003',
    'homepage-stats',
    'Estatísticas Homepage',
    'a0000000-0000-0000-0000-000000000001',
    'node/homepage_stat',
    '{
        "label":  { "source": "attributes.title", "type": "text" },
        "value":  { "source": "attributes.field_stat_value", "type": "text" },
        "icon":   { "source": "attributes.field_icon_name", "type": "text" },
        "suffix": { "source": "attributes.field_stat_suffix", "type": "text" }
    }'::jsonb,
    'field_weight',
    true,
    600,
    'stat-cards',
    true
) ON CONFLICT (slot_id) DO NOTHING;

-- Slot: Main Menu (menu-tree)
INSERT INTO cms_slot (id, slot_id, label, source_id, content_type, field_mapping, sort_param, filter_published, cache_ttl_seconds, renderer_hint, enabled)
VALUES (
    'b0000000-0000-0000-0000-000000000004',
    'menu-main',
    'Menu Principal',
    'a0000000-0000-0000-0000-000000000001',
    'menu_items/main',
    '{
        "title":  { "source": "attributes.title", "type": "text" },
        "url":    { "source": "attributes.url", "type": "url" },
        "parent": { "source": "attributes.parent", "type": "text" },
        "weight": { "source": "attributes.weight", "type": "integer" }
    }'::jsonb,
    'weight',
    true,
    600,
    'menu-tree',
    true
) ON CONFLICT (slot_id) DO NOTHING;

