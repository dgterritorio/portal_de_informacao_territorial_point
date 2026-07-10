-- V8: Add language column to catalog_entries table for i18n support
-- Supported languages: 'pt' (Portuguese - default), 'en' (English)

-- Add language column with default value 'pt' (Portuguese)
ALTER TABLE catalog_entries ADD COLUMN language VARCHAR(10) NOT NULL DEFAULT 'pt';

-- Create index for language-based queries
CREATE INDEX idx_catalog_language ON catalog_entries(language);

-- Create composite index for common query pattern (language + active + display_order)
CREATE INDEX idx_catalog_language_active ON catalog_entries(language, is_active);

