CREATE TABLE cms_page (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug        VARCHAR(255) NOT NULL UNIQUE,         -- e.g. "dgt/quem-somos"
    page_title  VARCHAR(500) NOT NULL,
    slot_id     VARCHAR(255) NOT NULL,                -- FK-by-value to cms_slot.slot_id
    nav_label   VARCHAR(255),                         -- label shown in header nav
    nav_order   INTEGER NOT NULL DEFAULT 0,
    nav_enabled BOOLEAN NOT NULL DEFAULT FALSE,
    enabled     BOOLEAN NOT NULL DEFAULT TRUE,
    created_at  TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_cms_page_slug ON cms_page (slug);
CREATE INDEX idx_cms_page_nav  ON cms_page (nav_order) WHERE nav_enabled = TRUE;
