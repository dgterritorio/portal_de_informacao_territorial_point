-- Create catalog_entries table for storing catalog search entries
-- Used by DirectionSearchBar to provide quick and rich search results
CREATE TABLE IF NOT EXISTS catalog_entries (
    id BIGSERIAL PRIMARY KEY,
    search_term VARCHAR(255) NOT NULL,
    label VARCHAR(100) NOT NULL,
    persona VARCHAR(50) NOT NULL,
    link VARCHAR(500) NOT NULL,
    description TEXT,
    display_order INTEGER DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by VARCHAR(100),
    updated_by VARCHAR(100),
    CONSTRAINT chk_persona CHECK (persona IN ('PUBLIC', 'RESEARCHER', 'GOVERNMENT', 'BUSINESS', 'EDUCATION', 'ALL'))
);

-- Create indexes for efficient queries
CREATE INDEX idx_catalog_search_term ON catalog_entries(search_term);
CREATE INDEX idx_catalog_label ON catalog_entries(label);
CREATE INDEX idx_catalog_persona ON catalog_entries(persona);
CREATE INDEX idx_catalog_search_persona ON catalog_entries(search_term, persona);

-- Add comments for documentation
COMMENT ON TABLE catalog_entries IS 'Catalog entries for quick search results in DirectionSearchBar';
COMMENT ON COLUMN catalog_entries.search_term IS 'Search term that users will type to find this entry';
COMMENT ON COLUMN catalog_entries.label IS 'Label for grouping related search terms';
COMMENT ON COLUMN catalog_entries.persona IS 'Target persona: PUBLIC, RESEARCHER, GOVERNMENT, BUSINESS, EDUCATION, or ALL';
COMMENT ON COLUMN catalog_entries.link IS 'Link/URL to direct the user to';
COMMENT ON COLUMN catalog_entries.description IS 'Optional description for the catalog entry';
COMMENT ON COLUMN catalog_entries.display_order IS 'Display order/priority (lower numbers appear first)';
COMMENT ON COLUMN catalog_entries.is_active IS 'Whether this entry is active/published';
COMMENT ON COLUMN catalog_entries.created_by IS 'Keycloak username of the user who created this entry';
COMMENT ON COLUMN catalog_entries.updated_by IS 'Keycloak username of the user who last updated this entry';

-- Insert sample catalog entries
INSERT INTO catalog_entries (search_term, label, persona, link, description, display_order, is_active, created_by, updated_by)
VALUES
    ('população', 'Demografia', 'ALL', '/dados/populacao', 'Dados sobre população de Portugal', 1, true, 'system', 'system'),
    ('population', 'Demographics', 'ALL', '/dados/populacao', 'Population data for Portugal', 1, true, 'system', 'system'),
    ('economia', 'Economia', 'ALL', '/dados/economia', 'Indicadores económicos de Portugal', 2, true, 'system', 'system'),
    ('economy', 'Economy', 'ALL', '/dados/economia', 'Economic indicators for Portugal', 2, true, 'system', 'system'),
    ('mapa', 'Mapas', 'ALL', '/mapa', 'Visualização de dados geográficos', 3, true, 'system', 'system'),
    ('map', 'Maps', 'ALL', '/mapa', 'Geographic data visualization', 3, true, 'system', 'system'),
    ('estatísticas', 'Estatísticas', 'RESEARCHER', '/dados/estatisticas', 'Estatísticas detalhadas para investigação', 4, true, 'system', 'system'),
    ('statistics', 'Statistics', 'RESEARCHER', '/dados/estatisticas', 'Detailed statistics for research', 4, true, 'system', 'system'),
    ('território', 'Território', 'GOVERNMENT', '/dados/territorio', 'Informação territorial oficial', 5, true, 'system', 'system'),
    ('territory', 'Territory', 'GOVERNMENT', '/dados/territorio', 'Official territorial information', 5, true, 'system', 'system')
ON CONFLICT DO NOTHING;

