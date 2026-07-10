-- Information Systems table: manages the "Sistemas de Informação" dropdown menu entries
-- and the system detail pages in the PoInT portal.
CREATE TABLE IF NOT EXISTS info_system (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug              VARCHAR(100) NOT NULL UNIQUE,
    acronym           VARCHAR(50)  NOT NULL,
    full_name         VARCHAR(500) NOT NULL,
    description       TEXT,
    system_url        VARCHAR(2048),
    logo_src          VARCHAR(2048),
    icon_key          VARCHAR(50),
    menu_description  VARCHAR(500),
    menu_order        INTEGER      NOT NULL DEFAULT 0,
    menu_enabled      BOOLEAN      NOT NULL DEFAULT TRUE,
    page_enabled      BOOLEAN      NOT NULL DEFAULT TRUE,
    slot_id           VARCHAR(255),
    created_at        TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at        TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_info_system_slug        ON info_system (slug);
CREATE INDEX idx_info_system_menu_order  ON info_system (menu_order) WHERE menu_enabled = TRUE;

COMMENT ON TABLE  info_system IS 'Information system entries for the "Sistemas de Informação" menu and pages';
COMMENT ON COLUMN info_system.slug             IS 'URL slug, e.g. snig, snic — used as /sistemas/{slug}';
COMMENT ON COLUMN info_system.acronym          IS 'Short name shown in menu, e.g. SNIG';
COMMENT ON COLUMN info_system.full_name        IS 'Full system name, e.g. Sistema Nacional de Informação Geográfica';
COMMENT ON COLUMN info_system.description       IS 'Paragraph shown on the system page hero';
COMMENT ON COLUMN info_system.system_url        IS 'External URL of the actual system site';
COMMENT ON COLUMN info_system.logo_src          IS 'Path to logo image, e.g. /images/logos/SNIG Ativo 9@300x.png';
COMMENT ON COLUMN info_system.icon_key          IS 'Icon identifier for the dropdown menu';
COMMENT ON COLUMN info_system.menu_description  IS 'Subtitle text in the dropdown menu';
COMMENT ON COLUMN info_system.menu_order        IS 'Display order in the dropdown (lower = first)';
COMMENT ON COLUMN info_system.menu_enabled      IS 'Whether this entry appears in the header dropdown';
COMMENT ON COLUMN info_system.page_enabled      IS 'Whether the system page is accessible';
COMMENT ON COLUMN info_system.slot_id           IS 'Optional CMS slot for nav cards from Drupal (FK-by-value to cms_slot.slot_id)';