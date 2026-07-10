-- =============================================================================
-- CMS Settings table — key-value-locale store for global CMS configuration
-- =============================================================================
CREATE TABLE IF NOT EXISTS cms_setting (
    id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    setting_key VARCHAR(64) NOT NULL,
    locale      VARCHAR(10) NOT NULL,
    value       TEXT,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (setting_key, locale)
);

-- Seed default values for the content dropdown label
INSERT INTO cms_setting (setting_key, locale, value)
VALUES ('contentDropdownLabel', 'pt', 'Conteudo')
ON CONFLICT (setting_key, locale) DO NOTHING;

INSERT INTO cms_setting (setting_key, locale, value)
VALUES ('contentDropdownLabel', 'en', 'Content')
ON CONFLICT (setting_key, locale) DO NOTHING;
