-- RNDG Catalog Entries: stores metadata records from the SNIG GeoNetwork catalog
CREATE TABLE IF NOT EXISTS rndg_catalog_entries (
    id                  BIGSERIAL PRIMARY KEY,
    uuid                VARCHAR(200) UNIQUE NOT NULL,
    geonetwork_id       INTEGER NOT NULL,
    schema_id           VARCHAR(100),
    create_date         DATE,
    change_date         DATE NOT NULL,
    source              VARCHAR(200),
    topic_cats          TEXT,
    inspire_theme_uris  TEXT,
    org_name            VARCHAR(500),
    first_seen_at       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at          TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_rndg_uuid ON rndg_catalog_entries(uuid);
CREATE INDEX idx_rndg_change_date ON rndg_catalog_entries(change_date DESC);
CREATE INDEX idx_rndg_first_seen ON rndg_catalog_entries(first_seen_at DESC);

-- Singleton table to track polling state
CREATE TABLE IF NOT EXISTS rndg_poll_state (
    id               INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
    last_poll_at     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    last_change_date DATE,
    entries_fetched  INTEGER DEFAULT 0
);

