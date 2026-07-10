-- Add title and default_abstract columns to rndg_catalog_entries
-- These fields are populated from the SNIG/GeoNetwork fast=index response

ALTER TABLE rndg_catalog_entries
    ADD COLUMN IF NOT EXISTS title TEXT,
    ADD COLUMN IF NOT EXISTS default_abstract TEXT;

