-- V9: Seed catalog_entries with data matching directionData.ts categories and options
-- This replaces the sample data from V7 with the actual category options

-- First, delete the sample entries from V7
DELETE FROM catalog_entries WHERE created_by = 'system';

-- Insert Portuguese entries (16 options from 6 categories)
-- Category: maps-geo (Mapas e Geoespacial)
INSERT INTO catalog_entries (search_term, label, persona, link, description, display_order, is_active, language, created_by, updated_by) VALUES
('SNIG - Sistema Nacional de Informação Geográfica', 'maps-geo', 'ALL', 'https://snig.dgterritorio.gov.pt', 'Acesso ao portal principal do SNIG com catálogo de dados geográficos', 1, true, 'pt', 'system', 'system'),
('Visualizador de Mapas Interativo', 'maps-geo', 'ALL', '/mapa', 'Explore mapas interativos com camadas temáticas de Portugal', 2, true, 'pt', 'system', 'system'),
('Catálogo de Dados Geográficos', 'maps-geo', 'ALL', 'https://snig.dgterritorio.gov.pt/geoportal', 'Pesquise e descarregue dados geográficos oficiais', 3, true, 'pt', 'system', 'system'),

-- Category: statistics (Dados Estatísticos)
('OOTU - Observatório do Ordenamento do Território e Urbanismo', 'statistics', 'ALL', 'https://www.dgterritorio.gov.pt/Observatorio', 'Indicadores e estatísticas sobre ordenamento do território', 1, true, 'pt', 'system', 'system'),
('Estatísticas Territoriais', 'statistics', 'ALL', '/mapa', 'Dados estatísticos sobre uso do solo e território', 2, true, 'pt', 'system', 'system'),
('Indicadores Demográficos', 'statistics', 'ALL', '/', 'População, densidade e outros indicadores demográficos', 3, true, 'pt', 'system', 'system'),

-- Category: planning (Planeamento Territorial)
('PDM - Planos Diretores Municipais', 'planning', 'ALL', 'https://snig.dgterritorio.gov.pt', 'Consulte os planos diretores dos municípios portugueses', 1, true, 'pt', 'system', 'system'),
('PROT - Planos Regionais de Ordenamento do Território', 'planning', 'ALL', 'https://www.dgterritorio.gov.pt', 'Aceda aos planos regionais de ordenamento', 2, true, 'pt', 'system', 'system'),
('Instrumentos de Gestão Territorial', 'planning', 'ALL', 'https://www.dgterritorio.gov.pt', 'Consulte todos os instrumentos de gestão territorial', 3, true, 'pt', 'system', 'system'),

-- Category: urbanism (Urbanismo e Construção)
('Licenciamento Urbanístico', 'urbanism', 'ALL', 'https://www.dgterritorio.gov.pt', 'Informação sobre processos de licenciamento', 1, true, 'pt', 'system', 'system'),
('Cadastro Predial', 'urbanism', 'ALL', 'https://www.dgterritorio.gov.pt', 'Consulte informação cadastral e predial', 2, true, 'pt', 'system', 'system'),

-- Category: environment (Ambiente e Natura)
('Rede Natura 2000', 'environment', 'ALL', 'https://snig.dgterritorio.gov.pt', 'Áreas classificadas da Rede Natura 2000', 1, true, 'pt', 'system', 'system'),
('Áreas Protegidas', 'environment', 'ALL', '/mapa', 'Consulte áreas protegidas e de conservação', 2, true, 'pt', 'system', 'system'),

-- Category: documentation (Documentação e Legislação)
('Legislação Territorial', 'documentation', 'ALL', 'https://www.dgterritorio.gov.pt', 'Aceda à legislação sobre ordenamento do território', 1, true, 'pt', 'system', 'system'),
('Normas Técnicas', 'documentation', 'ALL', 'https://www.dgterritorio.gov.pt', 'Consulte normas técnicas e especificações', 2, true, 'pt', 'system', 'system'),
('Publicações DGT', 'documentation', 'ALL', 'https://www.dgterritorio.gov.pt', 'Aceda a publicações e documentos técnicos', 3, true, 'pt', 'system', 'system');

-- Insert English entries (16 options from 6 categories)
-- Category: maps-geo (Maps and Geospatial)
INSERT INTO catalog_entries (search_term, label, persona, link, description, display_order, is_active, language, created_by, updated_by) VALUES
('SNIG - National Geographic Information System', 'maps-geo', 'ALL', 'https://snig.dgterritorio.gov.pt', 'Access the main SNIG portal with geographic data catalog', 1, true, 'en', 'system', 'system'),
('Interactive Map Viewer', 'maps-geo', 'ALL', '/mapa', 'Explore interactive maps with thematic layers of Portugal', 2, true, 'en', 'system', 'system'),
('Geographic Data Catalog', 'maps-geo', 'ALL', 'https://snig.dgterritorio.gov.pt/geoportal', 'Search and download official geographic data', 3, true, 'en', 'system', 'system'),

-- Category: statistics (Statistical Data)
('OOTU - Territorial Planning and Urbanism Observatory', 'statistics', 'ALL', 'https://www.dgterritorio.gov.pt/Observatorio', 'Indicators and statistics on territorial planning', 1, true, 'en', 'system', 'system'),
('Territorial Statistics', 'statistics', 'ALL', '/mapa', 'Statistical data on land use and territory', 2, true, 'en', 'system', 'system'),
('Demographic Indicators', 'statistics', 'ALL', '/', 'Population, density and other demographic indicators', 3, true, 'en', 'system', 'system'),

-- Category: planning (Territorial Planning)
('PDM - Municipal Master Plans', 'planning', 'ALL', 'https://snig.dgterritorio.gov.pt', 'Consult the master plans of Portuguese municipalities', 1, true, 'en', 'system', 'system'),
('PROT - Regional Territorial Planning Plans', 'planning', 'ALL', 'https://www.dgterritorio.gov.pt', 'Access regional planning plans', 2, true, 'en', 'system', 'system'),
('Territorial Management Instruments', 'planning', 'ALL', 'https://www.dgterritorio.gov.pt', 'Consult all territorial management instruments', 3, true, 'en', 'system', 'system'),

-- Category: urbanism (Urbanism and Construction)
('Urban Licensing', 'urbanism', 'ALL', 'https://www.dgterritorio.gov.pt', 'Information on licensing processes', 1, true, 'en', 'system', 'system'),
('Property Cadastre', 'urbanism', 'ALL', 'https://www.dgterritorio.gov.pt', 'Consult cadastral and property information', 2, true, 'en', 'system', 'system'),

-- Category: environment (Environment and Natura)
('Natura 2000 Network', 'environment', 'ALL', 'https://snig.dgterritorio.gov.pt', 'Classified areas of the Natura 2000 Network', 1, true, 'en', 'system', 'system'),
('Protected Areas', 'environment', 'ALL', '/mapa', 'Consult protected and conservation areas', 2, true, 'en', 'system', 'system'),

-- Category: documentation (Documentation and Legislation)
('Territorial Legislation', 'documentation', 'ALL', 'https://www.dgterritorio.gov.pt', 'Access legislation on territorial planning', 1, true, 'en', 'system', 'system'),
('Technical Standards', 'documentation', 'ALL', 'https://www.dgterritorio.gov.pt', 'Consult technical standards and specifications', 2, true, 'en', 'system', 'system'),
('DGT Publications', 'documentation', 'ALL', 'https://www.dgterritorio.gov.pt', 'Access publications and technical documents', 3, true, 'en', 'system', 'system');

