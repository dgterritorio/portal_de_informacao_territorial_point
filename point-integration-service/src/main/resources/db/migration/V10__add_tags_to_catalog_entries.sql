-- V10: Add tags support for catalog entries
-- Tags are searchable terms that help users find catalog entries

-- Create catalog_entry_tags table for storing tags (JPA @ElementCollection mapping)
CREATE TABLE catalog_entry_tags (
    catalog_entry_id BIGINT NOT NULL,
    tag VARCHAR(100) NOT NULL,
    CONSTRAINT fk_catalog_entry_tags_entry 
        FOREIGN KEY (catalog_entry_id) 
        REFERENCES catalog_entries(id) 
        ON DELETE CASCADE
);

-- Add index on tag column for efficient searching
CREATE INDEX idx_catalog_entry_tags_tag ON catalog_entry_tags(tag);

-- Add index on catalog_entry_id for efficient joins
CREATE INDEX idx_catalog_entry_tags_entry_id ON catalog_entry_tags(catalog_entry_id);

-- Add composite index for tag searches (case-insensitive via LOWER)
CREATE INDEX idx_catalog_entry_tags_tag_lower ON catalog_entry_tags(LOWER(tag));

