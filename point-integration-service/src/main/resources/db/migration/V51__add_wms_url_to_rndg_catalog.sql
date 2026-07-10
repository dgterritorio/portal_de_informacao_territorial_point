-- Add wms_url column to rndg_catalog_entries table
-- Stores the WMS GetCapabilities URL extracted from RNDG metadata link field
-- Format: pipe-delimited entries where protocol field contains "OGC:WMS"

ALTER TABLE rndg_catalog_entries
ADD COLUMN wms_url TEXT;

COMMENT ON COLUMN rndg_catalog_entries.wms_url IS 'WMS GetCapabilities URL extracted from RNDG link field (OGC:WMS protocol)';