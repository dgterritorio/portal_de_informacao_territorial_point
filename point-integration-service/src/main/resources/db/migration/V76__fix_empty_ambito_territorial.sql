-- V76: Fix empty ambito_territorial values to NULL and allow NULL in column definition
-- V75 seed used empty strings for some entries; Hibernate @Enumerated can't map '' to enum
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'catalog_resources') THEN
        ALTER TABLE catalog_resources ALTER COLUMN ambito_territorial DROP NOT NULL;
        UPDATE catalog_resources SET ambito_territorial = NULL WHERE ambito_territorial = '';
    END IF;
END $$;
