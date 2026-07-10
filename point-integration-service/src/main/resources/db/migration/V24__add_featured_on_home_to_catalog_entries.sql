-- V24: Add featured_on_home flag to catalog_entries
-- Controls which category groups appear on the portal home page.
-- A label/category is featured on the home page if at least one of its entries has this flag set to true.

ALTER TABLE catalog_entries
    ADD COLUMN featured_on_home BOOLEAN NOT NULL DEFAULT FALSE;

CREATE INDEX idx_catalog_featured_on_home ON catalog_entries (featured_on_home);

COMMENT ON COLUMN catalog_entries.featured_on_home IS
    'When true, this entry''s label group is eligible to appear on the portal home page category grid.';

