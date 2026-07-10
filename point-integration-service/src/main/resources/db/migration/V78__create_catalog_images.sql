-- V78: Create catalog_images table for reusable catalog entry images
-- Stores uploaded images as BYTEA in the database (no filesystem dependency)
CREATE TABLE catalog_images (
    id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    original_filename  VARCHAR(255) NOT NULL,
    content_type       VARCHAR(100) NOT NULL,
    file_size_bytes    BIGINT NOT NULL,
    image_data         BYTEA NOT NULL,
    created_at         TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    created_by         VARCHAR(100)
);

CREATE INDEX idx_catalog_images_created_at ON catalog_images(created_at DESC);
