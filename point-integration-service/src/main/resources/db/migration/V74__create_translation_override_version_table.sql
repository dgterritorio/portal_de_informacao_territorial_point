-- Append-only table storing versioned i18n overrides per namespace.
-- Each row is a full snapshot of the bilingual override content for one
-- namespace at the time it was saved. The "current" override for a namespace
-- is simply its most recent row (highest id). Restoring copies an old row's
-- content into a brand-new row, keeping history intact and auditable.
CREATE TABLE translation_override_version (
    id               BIGSERIAL     PRIMARY KEY,
    namespace        VARCHAR(100)  NOT NULL,
    content_json     JSONB         NOT NULL,
    created_at       TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    created_by       VARCHAR(255)  NOT NULL,
    restored_from_id BIGINT        NULL REFERENCES translation_override_version(id)
);

CREATE INDEX idx_translation_override_version_namespace
    ON translation_override_version (namespace, id DESC);

COMMENT ON TABLE translation_override_version IS 'Append-only version history of i18n string overrides for point-web, grouped by namespace. The latest row per namespace is the active override; restoring copies an old row into a new one.';
