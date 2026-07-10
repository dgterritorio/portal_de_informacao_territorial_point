-- V44: Generic key-value configuration table for platform-wide settings.
--
-- config_value stores any scalar or JSON string.
-- Keys use dot-notation namespaces, e.g. 'dgt.nav.excluded_titles'.

CREATE TABLE IF NOT EXISTS app_config (
    config_key   VARCHAR(200) PRIMARY KEY,
    config_value TEXT         NOT NULL DEFAULT '',
    updated_at   TIMESTAMPTZ  NOT NULL DEFAULT now()
);

-- Seed: DGT navigation excluded titles (empty by default — no items hidden)
INSERT INTO app_config (config_key, config_value)
VALUES ('dgt.nav.excluded_titles', '[]')
ON CONFLICT (config_key) DO NOTHING;

