-- Increase field lengths in catalog_entries table to accommodate longer values from CSV imports
-- This migration increases the length of search_term, label, and link columns

-- Increase search_term from 255 to 1000 characters
ALTER TABLE catalog_entries ALTER COLUMN search_term TYPE VARCHAR(1000);

-- Increase label from 100 to 200 characters
ALTER TABLE catalog_entries ALTER COLUMN label TYPE VARCHAR(200);

-- Increase link from 500 to 1000 characters
ALTER TABLE catalog_entries ALTER COLUMN link TYPE VARCHAR(1000);

