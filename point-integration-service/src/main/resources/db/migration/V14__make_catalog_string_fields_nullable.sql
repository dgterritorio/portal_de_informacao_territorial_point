-- Make string fields nullable in catalog_entries table
-- This allows for more flexible data import from CSV files

ALTER TABLE catalog_entries ALTER COLUMN search_term DROP NOT NULL;
ALTER TABLE catalog_entries ALTER COLUMN label DROP NOT NULL;
ALTER TABLE catalog_entries ALTER COLUMN persona DROP NOT NULL;
ALTER TABLE catalog_entries ALTER COLUMN link DROP NOT NULL;
ALTER TABLE catalog_entries ALTER COLUMN language DROP NOT NULL;

