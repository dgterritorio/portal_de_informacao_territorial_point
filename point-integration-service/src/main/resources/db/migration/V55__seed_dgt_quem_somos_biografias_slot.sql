-- V55: Register the DGT "Quem Somos" biographies CMS slot and the CMS page that links to it.
--
-- node--biografia: langcode = 'und' (language-neutral) so we use langcode_strategy = 'none'
-- to avoid sending a filter[langcode] query parameter which would return zero results.

INSERT INTO cms_slot (id, slot_id, label, source_id, content_type, field_mapping,
                      sort_param, filter_published, cache_ttl_seconds,
                      renderer_hint, langcode_strategy, enabled)
VALUES (
    'b0000000-0000-0000-0000-000000000007',
    'dgt-quem-somos-biografias',
    'Quem Somos — Biografias DGT',
    'a0000000-0000-0000-0000-000000000002',
    'node/biografia',
    '{
        "title":    { "source": "attributes.title",                       "type": "text"    },
        "body":     { "source": "attributes.body.value",                  "type": "html"    },
        "timeline": { "source": "attributes.field_biografia_datas_.value","type": "html"    },
        "order":    { "source": "attributes.field_ordenacao",             "type": "integer" },
        "slug":     { "source": "attributes.path.alias",                  "type": "text"    },
        "image":    { "source": "relationships.field_image",              "type": "image"   }
    }'::jsonb,
    'field_ordenacao',
    true,
    600,
    'generic-list',
    'none',
    true
) ON CONFLICT (slot_id) DO NOTHING;

INSERT INTO cms_page (slug, page_title, slot_id, nav_label, nav_order, nav_enabled, enabled)
VALUES (
    'dgt/quem-somos',
    'Quem Somos',
    'dgt-quem-somos-biografias',
    'Quem Somos',
    10,
    true,
    true
) ON CONFLICT (slug) DO NOTHING;
