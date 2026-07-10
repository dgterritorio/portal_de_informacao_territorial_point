-- Navigation items for information system pages.
-- Each system page shows a grid of navigation cards linking to external resources.
CREATE TABLE IF NOT EXISTS info_system_nav_item (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    system_id       UUID         NOT NULL REFERENCES info_system(id) ON DELETE CASCADE,
    title           VARCHAR(500) NOT NULL,
    description     VARCHAR(1000),
    href            VARCHAR(2048) NOT NULL,
    is_external     BOOLEAN      NOT NULL DEFAULT TRUE,
    icon_key        VARCHAR(50),
    display_order   INTEGER      NOT NULL DEFAULT 0,
    enabled         BOOLEAN      NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_info_system_nav_item_system ON info_system_nav_item (system_id, display_order);

COMMENT ON TABLE  info_system_nav_item IS 'Navigation cards shown on each information system page';
COMMENT ON COLUMN info_system_nav_item.icon_key      IS 'Icon identifier from the predefined SystemIcons registry';
COMMENT ON COLUMN info_system_nav_item.display_order  IS 'Card position in the grid (lower = first)';
COMMENT ON COLUMN info_system_nav_item.is_external    IS 'Whether the link opens in a new tab';