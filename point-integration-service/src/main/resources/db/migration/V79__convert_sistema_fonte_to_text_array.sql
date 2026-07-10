-- V79: Convert sistema_fonte from single VARCHAR to TEXT[] array
-- Supports multi-select Sistema/Fonte values in catalog resources.

-- Step 1: Add temporary column
ALTER TABLE catalog_resources ADD COLUMN sistema_fonte_new TEXT[];

-- Step 2: Migrate existing single values into arrays
UPDATE catalog_resources
SET sistema_fonte_new = ARRAY[sistema_fonte]
WHERE sistema_fonte IS NOT NULL AND sistema_fonte != '';

-- Step 3: Drop old column
ALTER TABLE catalog_resources DROP COLUMN sistema_fonte;

-- Step 4: Rename new column
ALTER TABLE catalog_resources RENAME COLUMN sistema_fonte_new TO sistema_fonte;

-- Step 5: Add GIN index for array overlap search
CREATE INDEX IF NOT EXISTS idx_catalog_resources_sistema_fonte_gin
    ON catalog_resources USING GIN (sistema_fonte);
