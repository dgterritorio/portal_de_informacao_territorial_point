-- V41: Seed the public DGT (dgterritorio.gov.pt) Drupal JSON:API as a read-only CMS source
-- and register a news slot that consumes node/article from it.
--
-- DGT article field mapping (based on live JSON:API inspection):
--   attributes.title                → title
--   attributes.body.summary         → summary  (plain text teaser)
--   attributes.body.value           → body     (full HTML)
--   attributes.field_data_do_artigo → date     (ISO date string, e.g. "2026-03-18")
--   attributes.published_at         → publishedAt (ISO-8601 with offset)
--   attributes.path.alias           → slug     (URL alias, e.g. /my-article)
--   relationships.field_image       → image    (file--file relationship, resolved via ?include=field_image)
--
-- langcode_strategy = 'pt-pt': DGT content is tagged langcode=pt-pt so we pin
-- the filter to that value to avoid returning zero results.

INSERT INTO cms_source (id, name, type, base_url, auth_type, enabled)
VALUES (
    'a0000000-0000-0000-0000-000000000002',
    'DGT Território (dgterritorio.gov.pt)',
    'DRUPAL_JSONAPI',
    'https://www.dgterritorio.gov.pt/jsonapi',
    'NONE',
    true
) ON CONFLICT (id) DO NOTHING;

-- Slot: DGT News — consumes node/article from the public DGT Drupal instance
INSERT INTO cms_slot (id, slot_id, label, source_id, content_type, field_mapping,
                      sort_param, filter_published, cache_ttl_seconds,
                      renderer_hint, langcode_strategy, enabled)
VALUES (
    'b0000000-0000-0000-0000-000000000005',
    'dgt-news',
    'Notícias DGT',
    'a0000000-0000-0000-0000-000000000002',
    'node/article',
    '{
        "title":       { "source": "attributes.title",                "type": "text"     },
        "summary":     { "source": "attributes.body.summary",         "type": "text"     },
        "body":        { "source": "attributes.body.value",           "type": "html"     },
        "date":        { "source": "attributes.field_data_do_artigo", "type": "text"     },
        "publishedAt": { "source": "attributes.published_at",         "type": "text"     },
        "slug":        { "source": "attributes.path.alias",           "type": "text"     },
        "image":       { "source": "relationships.field_image",       "type": "image"    }
    }'::jsonb,
    '-created',
    true,
    300,
    'news-list',
    'pt-pt',
    true
) ON CONFLICT (slot_id) DO NOTHING;

