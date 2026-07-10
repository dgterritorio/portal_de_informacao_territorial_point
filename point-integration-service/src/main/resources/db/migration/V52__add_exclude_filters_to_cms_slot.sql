-- Add exclude_filters column to cms_slot for post-mapping item exclusion.
-- Each slot can define a JSON array of filter rules; items matching ANY rule are excluded.
-- Filter rule schema: { "field": "<mappedFieldName>", "operator": "eq|contains|starts_with", "value": "<string>" }
-- Operators are case-insensitive; field values are URL-decoded before comparison.
ALTER TABLE cms_slot ADD COLUMN exclude_filters JSONB NOT NULL DEFAULT '[]'::jsonb;
