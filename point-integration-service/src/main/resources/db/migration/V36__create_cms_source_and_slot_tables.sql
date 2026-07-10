-- Generic CMS middleware tables: cms_source and cms_slot
-- Part of the Drupal Integration plan — generic, slot-based CMS content delivery

-- cms_source: a CMS connection (the "where")
CREATE TABLE IF NOT EXISTS cms_source (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name            TEXT NOT NULL,
    type            VARCHAR(50) NOT NULL DEFAULT 'DRUPAL_JSONAPI',
    base_url        TEXT NOT NULL,
    auth_type       VARCHAR(20) NOT NULL DEFAULT 'NONE',
    auth_username   TEXT,
    auth_password   TEXT,
    enabled         BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_cms_source_type CHECK (type IN ('DRUPAL_JSONAPI')),
    CONSTRAINT chk_cms_auth_type CHECK (auth_type IN ('NONE', 'BASIC', 'BEARER'))
);

COMMENT ON TABLE cms_source IS 'CMS source connections (e.g. Drupal instances)';
COMMENT ON COLUMN cms_source.type IS 'CMS type: DRUPAL_JSONAPI (extensible)';
COMMENT ON COLUMN cms_source.auth_type IS 'Authentication type: NONE, BASIC, or BEARER';
COMMENT ON COLUMN cms_source.auth_username IS 'AES-encrypted username for BASIC auth';
COMMENT ON COLUMN cms_source.auth_password IS 'AES-encrypted password/token for BASIC/BEARER auth';

-- cms_slot: a content area (the "what" and "how")
CREATE TABLE IF NOT EXISTS cms_slot (
    id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slot_id             TEXT NOT NULL UNIQUE,
    label               TEXT NOT NULL,
    source_id           UUID NOT NULL REFERENCES cms_source(id),
    content_type        TEXT NOT NULL,
    field_mapping       JSONB NOT NULL DEFAULT '{}',
    sort_param          TEXT,
    filter_published    BOOLEAN NOT NULL DEFAULT TRUE,
    cache_ttl_seconds   INTEGER NOT NULL DEFAULT 300,
    renderer_hint       TEXT,
    enabled             BOOLEAN NOT NULL DEFAULT TRUE,
    created_at          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_cms_slot_slot_id ON cms_slot(slot_id);
CREATE INDEX idx_cms_slot_source_id ON cms_slot(source_id);

COMMENT ON TABLE cms_slot IS 'CMS content slots — reusable content areas driven by configuration';
COMMENT ON COLUMN cms_slot.slot_id IS 'Unique human-readable key, e.g. news, faq, homepage-stats';
COMMENT ON COLUMN cms_slot.content_type IS 'Drupal resource path, e.g. node/news, menu_items/main';
COMMENT ON COLUMN cms_slot.field_mapping IS 'JSON mapping of normalised field names to CMS attribute paths';
COMMENT ON COLUMN cms_slot.renderer_hint IS 'Frontend rendering contract: accordion, card-grid, news-list, menu-tree, stat-cards';

