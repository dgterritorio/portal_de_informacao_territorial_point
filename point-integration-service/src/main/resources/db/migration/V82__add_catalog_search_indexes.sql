-- V82__add_catalog_search_indexes.sql
--
-- Add GIN indexes to improve full-text search and array query performance.
-- GIN indexes are ideal for JSONB, arrays, and full-text search columns.

-- Full-text search vector index on concatenated text columns
CREATE INDEX IF NOT EXISTS idx_catalog_resources_search_vector
    ON catalog_resources
    USING GIN (to_tsvector('portuguese', COALESCE(titulo, '') || ' ' || COALESCE(descricao_curta, '') || ' ' || COALESCE(sigla, '')));

-- Array column indexes for filter queries (IN, &&, = operators)
CREATE INDEX IF NOT EXISTS idx_catalog_resources_temas
    ON catalog_resources USING GIN (temas);

CREATE INDEX IF NOT EXISTS idx_catalog_resources_sistema_fonte
    ON catalog_resources USING GIN (sistema_fonte);

-- ambito_territorial is varchar(50), not an array — use B-tree instead of GIN
CREATE INDEX IF NOT EXISTS idx_catalog_resources_ambito_territorial
    ON catalog_resources (ambito_territorial);

-- tipo_conteudo is varchar(50) — B-tree for exact-match filtering
CREATE INDEX IF NOT EXISTS idx_catalog_resources_tipo_conteudo
    ON catalog_resources (tipo_conteudo);

CREATE INDEX IF NOT EXISTS idx_catalog_resources_publico_alvo
    ON catalog_resources USING GIN (publico_alvo);

-- State index for filtering active/inactive resources
CREATE INDEX IF NOT EXISTS idx_catalog_resources_estado
    ON catalog_resources (estado);

-- Language index for language-based filtering
CREATE INDEX IF NOT EXISTS idx_catalog_resources_idioma
    ON catalog_resources (idioma);

-- Created date index for date range queries and sorting
CREATE INDEX IF NOT EXISTS idx_catalog_resources_created_at
    ON catalog_resources (created_at DESC);

-- Updated date index for audit queries
CREATE INDEX IF NOT EXISTS idx_catalog_resources_updated_at
    ON catalog_resources (updated_at DESC);

-- Composite index for common list query pattern (state + sort)
CREATE INDEX IF NOT EXISTS idx_catalog_resources_estado_prioridade_created
    ON catalog_resources (estado, prioridade ASC, created_at DESC);
