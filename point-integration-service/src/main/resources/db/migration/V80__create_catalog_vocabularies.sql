-- V80: Create catalog_vocabularies table with i18n labels for all catalog resource
-- classification fields. Seeds all 5 vocabulary types: TIPO_CONTEUDO (16),
-- AMBITO_TERRITORIAL (4), TEMAS (15), SISTEMAS_FONTE (17), PUBLICOS_ALVO (12).
-- Alters catalog_resources.tipo_conteudo and ambito_territorial to drop enum
-- constraints (data is already stored as plain strings).
-- Uses IF NOT EXISTS / ON CONFLICT DO NOTHING for idempotent re-runs.

-- =========================================================================
-- Table: catalog_vocabularies
-- =========================================================================
CREATE TABLE IF NOT EXISTS catalog_vocabularies (
    id              BIGSERIAL PRIMARY KEY,
    vocabulary_type VARCHAR(50)  NOT NULL,
    value           VARCHAR(255) NOT NULL,
    label_pt        VARCHAR(255) NOT NULL,
    label_en        VARCHAR(255) NOT NULL,
    sort_order      INTEGER      NOT NULL DEFAULT 0,
    created_at      TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_catalog_vocab_type_value UNIQUE (vocabulary_type, value)
);

CREATE INDEX IF NOT EXISTS idx_catalog_vocab_type ON catalog_vocabularies (vocabulary_type);

-- =========================================================================
-- Seed: TIPO_CONTEUDO (16 values)
-- =========================================================================
INSERT INTO catalog_vocabularies (vocabulary_type, value, label_pt, label_en, sort_order) VALUES
('TIPO_CONTEUDO', 'PLATAFORMA',                      'Plataforma',                              'Platform',                              1),
('TIPO_CONTEUDO', 'MAPA_VISUALIZADOR',                'Mapa / Visualizador',                     'Map / Viewer',                          2),
('TIPO_CONTEUDO', 'SERVICO_GEOGRAFICO_OGC_API',       'Serviço geográfico / OGC API',            'Geographic Service / OGC API',          3),
('TIPO_CONTEUDO', 'FERRAMENTA_ANALISE',               'Ferramenta de análise',                   'Analysis Tool',                         4),
('TIPO_CONTEUDO', 'CONJUNTO_DADOS',                   'Conjunto de dados',                       'Dataset',                                5),
('TIPO_CONTEUDO', 'METADADOS',                        'Metadados',                               'Metadata',                              6),
('TIPO_CONTEUDO', 'DOCUMENTO',                        'Documento',                               'Document',                              7),
('TIPO_CONTEUDO', 'LEGISLACAO_REGULAMENTO',           'Legislação / Regulamento',                  'Legislation / Regulation',             8),
('TIPO_CONTEUDO', 'MAPA_TEMATICO',                    'Mapa temático',                           'Thematic Map',                         9),
('TIPO_CONTEUDO', 'INSTRUMENTO_GESTAO_TERRITORIAL',   'Instrumento de Gestão Territorial',       'Territorial Management Instrument',    10),
('TIPO_CONTEUDO', 'PAGINA_INSTITUCIONAL',             'Página institucional',                    'Institutional Page',                   11),
('TIPO_CONTEUDO', 'PERGUNTA_FREQUENTE_AJUDA',         'Pergunta frequente / Ajuda',              'FAQ / Help',                           12),
('TIPO_CONTEUDO', 'PUBLICACAO',                       'Publicação',                              'Publication',                          13),
('TIPO_CONTEUDO', 'TUTORIAL',                         'Tutorial',                                'Tutorial',                             14)
ON CONFLICT (vocabulary_type, value) DO NOTHING;

-- =========================================================================
-- Seed: AMBITO_TERRITORIAL (4 values)
-- =========================================================================
INSERT INTO catalog_vocabularies (vocabulary_type, value, label_pt, label_en, sort_order) VALUES
('AMBITO_TERRITORIAL', 'NACIONAL',               'Nacional',                'National',               1),
('AMBITO_TERRITORIAL', 'PORTUGAL_CONTINENTAL',    'Portugal Continental',    'Continental Portugal',    2),
('AMBITO_TERRITORIAL', 'REGIONAL',               'Regional',                'Regional',                3),
('AMBITO_TERRITORIAL', 'MUNICIPAL',              'Municipal',               'Municipal',               4)
ON CONFLICT (vocabulary_type, value) DO NOTHING;

-- =========================================================================
-- Seed: TEMAS (15 values)
-- =========================================================================
INSERT INTO catalog_vocabularies (vocabulary_type, value, label_pt, label_en, sort_order) VALUES
('TEMAS', 'APIs e servicos geograficos',            'APIs e serviços geográficos',                     'APIs and Geographic Services',         1),
('TEMAS', 'Apoio ao utilizador',                     'Apoio ao utilizador',                            'User Support',                          2),
('TEMAS', 'Cadastro',                                'Cadastro',                                       'Cadastre',                              3),
('TEMAS', 'Cartografia',                             'Cartografia',                                    'Cartography',                           4),
('TEMAS', 'Cidades',                                 'Cidades',                                        'Cities',                                5),
('TEMAS', 'Dados abertos e interoperabilidade',      'Dados abertos e interoperabilidade',             'Open Data and Interoperability',        6),
('TEMAS', 'Imagens, ortofotos e detecao remota',     'Imagens, ortofotos e deteção remota',            'Imagery, Orthophotos and Remote Sensing', 7),
('TEMAS', 'Indicadores territoriais',                'Indicadores territoriais',                       'Territorial Indicators',                8),
('TEMAS', 'Limites administrativos',                 'Limites administrativos',                        'Administrative Boundaries',             9),
('TEMAS', 'Ocupacao e uso do solo',                  'Ocupação e uso do solo',                         'Land Use and Occupancy',               10),
('TEMAS', 'Ordenamento do territorio',               'Ordenamento do território',                      'Spatial Planning',                     11),
('TEMAS', 'Paisagem',                                'Paisagem',                                       'Landscape',                            12),
('TEMAS', 'Planeamento e paisagem',                  'Planeamento e paisagem',                         'Planning and Landscape',               13),
('TEMAS', 'Servidoes e restricoes de utilidade publica', 'Servidões e restrições de utilidade pública', 'Easements and Public Utility Restrictions', 14),
('TEMAS', 'Sistema de Gestao Territorial',           'Sistema de Gestão Territorial',                  'Territorial Management System',        15)
ON CONFLICT (vocabulary_type, value) DO NOTHING;

-- =========================================================================
-- Seed: SISTEMAS_FONTE (17 values)
-- =========================================================================
INSERT INTO catalog_vocabularies (vocabulary_type, value, label_pt, label_en, sort_order) VALUES
('SISTEMAS_FONTE', 'BDNC',                       'BDNC',                       'BDNC',                        1),
('SISTEMAS_FONTE', 'CNT',                        'CNT',                        'CNT',                         2),
('SISTEMAS_FONTE', 'DGT',                        'DGT',                        'DGT',                         3),
('SISTEMAS_FONTE', 'Forum das Cidades',          'Fórum das Cidades',          'Cities Forum',                4),
('SISTEMAS_FONTE', 'InC2',                       'InC2',                       'InC2',                        5),
('SISTEMAS_FONTE', 'IntelIGT',                   'IntelIGT',                   'IntelIGT',                    6),
('SISTEMAS_FONTE', 'InterGeoPT',                 'InterGeoPT',                 'InterGeoPT',                  7),
('SISTEMAS_FONTE', 'MapasPT',                    'MapasPT',                    'MapasPT',                     8),
('SISTEMAS_FONTE', 'OOTU',                       'OOTU',                       'OOTU',                        9),
('SISTEMAS_FONTE', 'Outra entidade publica',     'Outra entidade pública',     'Other Public Entity',        10),
('SISTEMAS_FONTE', 'PNAP',                       'PNAP',                       'PNAP',                       11),
('SISTEMAS_FONTE', 'PNPOT',                      'PNPOT',                      'PNPOT',                      12),
('SISTEMAS_FONTE', 'SIAUGI',                     'SIAUGI',                     'SIAUGI',                     13),
('SISTEMAS_FONTE', 'SMOS',                       'SMOS',                       'SMOS',                       14),
('SISTEMAS_FONTE', 'SNIC',                       'SNIC',                       'SNIC',                       15),
('SISTEMAS_FONTE', 'SNIG',                       'SNIG',                       'SNIG',                       16),
('SISTEMAS_FONTE', 'SNIT',                       'SNIT',                       'SNIT',                       17)
ON CONFLICT (vocabulary_type, value) DO NOTHING;

-- =========================================================================
-- Seed: PUBLICOS_ALVO (12 values)
-- =========================================================================
INSERT INTO catalog_vocabularies (vocabulary_type, value, label_pt, label_en, sort_order) VALUES
('PUBLICOS_ALVO', 'Administracao Publica',                 'Administração Pública',                      'Public Administration',                 1),
('PUBLICOS_ALVO', 'Cidadao',                              'Cidadão',                                     'Citizen',                               2),
('PUBLICOS_ALVO', 'Empresa / Consultor',                  'Empresa / Consultor',                       'Company / Consultant',                  3),
('PUBLICOS_ALVO', 'Estudante / Educador',                   'Estudante / Educador',                        'Student / Educator',                    4),
('PUBLICOS_ALVO', 'Investigador',                         'Investigador',                              'Researcher',                            5),
('PUBLICOS_ALVO', 'Outros tecnicos de entidades publicas', 'Outros técnicos de entidades públicas',    'Other Public Entity Technicians',       6),
('PUBLICOS_ALVO', 'Programador',            'Programador',                 'Developer',                             7),
('PUBLICOS_ALVO', 'Setor florestal',                      'Setor florestal',                           'Forestry Sector',                       8),
('PUBLICOS_ALVO', 'Tecnico CCDR',                         'Técnico CCDR',                              'CCDR Technician',                       9),
('PUBLICOS_ALVO', 'Tecnico municipal',                    'Técnico municipal',                         'Municipal Technician',                 10),
('PUBLICOS_ALVO', 'Tecnico SIG',                          'Técnico SIG',                               'GIS Technician',                       11)
ON CONFLICT (vocabulary_type, value) DO NOTHING;

-- =========================================================================
-- Alter catalog_resources columns: drop enum constraints
-- =========================================================================

DO $$
BEGIN
    ALTER TABLE catalog_resources DROP CONSTRAINT IF EXISTS catalog_resources_tipo_conteudo_check;
EXCEPTION WHEN undefined_object THEN NULL;
END $$;

DO $$
BEGIN
    ALTER TABLE catalog_resources DROP CONSTRAINT IF EXISTS catalog_resources_ambito_territorial_check;
EXCEPTION WHEN undefined_object THEN NULL;
END $$;
