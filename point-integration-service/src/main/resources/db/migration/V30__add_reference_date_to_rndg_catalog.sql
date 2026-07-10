-- Add reference_date column to rndg_catalog_entries
-- The dataset's own reference date (GeoNetwork "referenceDate" field),
-- distinct from change_date which tracks when the metadata record was last modified.

ALTER TABLE rndg_catalog_entries
    ADD COLUMN IF NOT EXISTS reference_date DATE;

CREATE INDEX IF NOT EXISTS idx_rndg_reference_date ON rndg_catalog_entries(reference_date DESC);

