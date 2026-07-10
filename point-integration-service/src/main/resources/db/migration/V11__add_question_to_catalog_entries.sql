-- Add question column to catalog_entries table
-- This field stores a free text question that is indexable for search
-- but not displayed to end users

ALTER TABLE catalog_entries ADD COLUMN question TEXT;

