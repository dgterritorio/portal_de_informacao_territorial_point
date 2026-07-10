-- V75: Create catalog_resources table (if not exists) for V15 catalog model.
-- Uses IF NOT EXISTS so it's safe for both fresh and existing DBs.
-- Seed data originally was here but was moved to V77.

CREATE TABLE IF NOT EXISTS catalog_resources (
    id                      BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    estado                  VARCHAR(20)  NOT NULL DEFAULT 'ATIVO',
    idioma                  VARCHAR(10)  NOT NULL DEFAULT 'PT',
    titulo                  VARCHAR(500) NOT NULL,
    sigla                   VARCHAR(100),
    descricao_curta         TEXT,
    use_este_recurso_para   TEXT,
    temas                   TEXT[],
    tipo_conteudo           VARCHAR(50),
    sistema_fonte           VARCHAR(500),
    ambito_territorial      VARCHAR(50),
    publico_alvo            TEXT[],
    necessidades_utilizador TEXT[],
    perguntas_associadas    TEXT[],
    palavras_chave          TEXT[],
    link_principal          VARCHAR(1000),
    link_mapa               VARCHAR(1000),
    link_download           VARCHAR(1000),
    link_metadados          VARCHAR(1000),
    link_api_servico        VARCHAR(1000),
    link_documentacao       VARCHAR(1000),
    disponibilidade_acesso  TEXT[],
    prioridade              VARCHAR(10)  NOT NULL DEFAULT 'MEDIA',
    badge_texto             VARCHAR(100),
    imagem_url              VARCHAR(1000),
    imagem_alt_text         VARCHAR(500),
    created_at              TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at              TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by              VARCHAR(100),
    updated_by              VARCHAR(100)
);

CREATE INDEX IF NOT EXISTS idx_catalog_resources_estado ON catalog_resources (estado);
CREATE INDEX IF NOT EXISTS idx_catalog_resources_idioma ON catalog_resources (idioma);
CREATE INDEX IF NOT EXISTS idx_catalog_resources_tipo_conteudo ON catalog_resources (tipo_conteudo);
CREATE INDEX IF NOT EXISTS idx_catalog_resources_ambito ON catalog_resources (ambito_territorial);
CREATE INDEX IF NOT EXISTS idx_catalog_resources_prioridade ON catalog_resources (prioridade);
CREATE INDEX IF NOT EXISTS idx_catalog_resources_sistema_fonte ON catalog_resources (sistema_fonte);
CREATE INDEX IF NOT EXISTS idx_catalog_resources_estado_idioma ON catalog_resources (estado, idioma);
