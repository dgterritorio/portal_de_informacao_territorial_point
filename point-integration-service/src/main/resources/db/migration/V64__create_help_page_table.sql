-- Creates the help_page table for storing editable page content as JSON documents.
-- Each row represents one page (e.g., ajuda). Content is bilingual with pt/en keys.
CREATE TABLE help_page (
    slug         VARCHAR(50)   PRIMARY KEY,
    content_json JSONB         NOT NULL,
    created_at   TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at   TIMESTAMPTZ   NOT NULL DEFAULT NOW()
);

COMMENT ON TABLE help_page IS 'Stores editable page content as JSON documents. Each row represents one page (e.g., ajuda). Content is bilingual with pt/en keys.';
