-- Add query_filters column to cms_slot for arbitrary JSON:API server-side filter parameters.
-- Stores a flat key-value map, e.g. {"filter[field_tema.name]": "Paisagem"}.
-- Nullable with default empty object so existing slots are unaffected.
ALTER TABLE cms_slot ADD COLUMN query_filters JSONB NOT NULL DEFAULT '{}'::jsonb;
