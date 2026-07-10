-- Add category column to catalog_entries table
-- Version: 13
-- Description: Adds category field to support thematic area classification from BD_PERGUNTAS e Respostas

-- Add category column
ALTER TABLE catalog_entries
ADD COLUMN category VARCHAR(50);

-- Add index for category filtering
CREATE INDEX IF NOT EXISTS idx_catalog_category ON catalog_entries(category);

-- Add composite index for category and active status
CREATE INDEX IF NOT EXISTS idx_catalog_category_active ON catalog_entries(category, is_active);

-- Add comment for documentation
COMMENT ON COLUMN catalog_entries.category IS 'Thematic area/domain category (e.g., CADASTRO, CARTOGRAFIA, ORDENAMENTO_TERRITORIO)';

