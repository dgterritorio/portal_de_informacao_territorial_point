-- Seed the 7 existing "Sistemas de Informação" entries and their navigation cards.
-- Data extracted from the hardcoded pages in point-web/src/pages/{snig,snic,snit,smos,bndc,intergeopt}.tsx
-- and the dropdown menu in point-web/src/components/AgoraHeaderPoint.tsx.

-- ── Information Systems ──────────────────────────────────────────────────────

INSERT INTO info_system (id, slug, acronym, full_name, description, system_url, logo_src, menu_description, menu_order, menu_enabled, page_enabled)
VALUES
  ('a0000000-0000-0000-0000-000000000001', 'snig',  'SNIG',  'Sistema Nacional de Informação Geográfica',
   'O SNIG é uma infraestrutura colaborativa que permite partilhar, pesquisar e aceder a informação geográfica através do Registo Nacional de Dados Geográficos.',
   'https://snig.dgterritorio.gov.pt',
   '/images/logos/SNIG Ativo 9@300x.png',
   'Sistema Nacional de Informação Geográfica',
   1, TRUE, TRUE),

  ('a0000000-0000-0000-0000-000000000002', 'snic',  'SNIC',  'Sistema Nacional de Informação Cadastral',
   'O SNIC suporta a execução, integração e conservação do cadastro predial em Portugal, disponibilizando serviços de consulta e gestão de informação sobre prédios cadastrados.',
   'https://www.dgterritorio.gov.pt/snic',
   '/images/logos/SNIC Ativo 17@300x.png',
   'Sistema Nacional de Informação Cadastral',
   2, TRUE, TRUE),

  ('a0000000-0000-0000-0000-000000000003', 'snit',  'SNIT',  'Sistema Nacional de Informação Territorial',
   'O SNIT é o sistema de informação que garante o acesso à informação sobre os Instrumentos de Gestão Territorial em vigor em Portugal, disponibilizando serviços de consulta, visualização e submissão de dados territoriais.',
   'https://www.dgterritorio.gov.pt/snit/',
   '/images/logos/SNIT Ativo 17@300x.png',
   'Sistema Nacional de Informação Territorial',
   3, TRUE, TRUE),

  ('a0000000-0000-0000-0000-000000000004', 'smos',  'SMOS',  'Sistema de Monitorização de Ocupação do Solo',
   'O SMOS é o sistema inovador concebido para produzir e disponibilizar informação cartográfica para a monitorização do território, recorrendo a tecnologias espaciais e inteligência artificial.',
   'https://smos.dgterritorio.gov.pt',
   '/images/logos/SMOS Ativo 9@300x.png',
   'Sistema de Monitorização de Ocupação do Solo',
   4, TRUE, TRUE),

  ('a0000000-0000-0000-0000-000000000005', 'bndc',  'BNDC',  'Base Nacional de Dados Cartográficos',
   'A BNDC é a base de dados cartográfica nacional, disponibilizando cartografia topográfica oficial e dados geográficos de referência para todo o território português.',
   'https://www.dgterritorio.gov.pt/cartografia/cartografia-topografica/bdnc',
   '/images/logos/BNDC Ativo 17@300x.png',
   'Base Nacional de Dados Cartográficos',
   5, TRUE, TRUE),

  ('a0000000-0000-0000-0000-000000000006', 'intelligt', 'InteliGT', 'Explorador de Pesquisa Territorial',
   'O InteliGT disponibiliza um webservice de pesquisa inteligente sobre Planos Diretores Municipais e Instrumentos de Gestão Territorial.',
   'https://intelligt.dgterritorio.gov.pt',
   NULL,
   'Explorador de Pesquisa Territorial',
   6, TRUE, TRUE),

  ('a0000000-0000-0000-0000-000000000007', 'intergeopt', 'InterGeoPT', 'Plataforma de Interoperabilidade Geográfica',
   'A InterGeoPT é a plataforma de interoperabilidade geográfica que promove a integração e partilha de dados e serviços territoriais entre organismos públicos e privados.',
   'https://www.dgterritorio.gov.pt',
   '/images/logos/InterGeo Ativo 17@300x.png',
   'Plataforma de Interoperabilidade Geográfica',
   7, TRUE, TRUE);

-- ── Navigation Cards ─────────────────────────────────────────────────────────

-- SNIG nav items
INSERT INTO info_system_nav_item (id, system_id, title, description, href, is_external, icon_key, display_order, enabled)
VALUES
  ('b0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000001',
   'Aceder ao Registo Nacional de Dados Geográficos', NULL,
   'https://snig.dgterritorio.gov.pt/rndg', TRUE, 'database', 1, TRUE),

  ('b0000000-0000-0000-0000-000000000002', 'a0000000-0000-0000-0000-000000000001',
   'Partilhar informação geográfica', NULL,
   'https://snig.dgterritorio.gov.pt/partilhar', TRUE, 'share', 2, TRUE),

  ('b0000000-0000-0000-0000-000000000003', 'a0000000-0000-0000-0000-000000000001',
   'Visualizador', NULL,
   'https://snig.dgterritorio.gov.pt/mapa/snig', TRUE, 'map', 3, TRUE),

  ('b0000000-0000-0000-0000-000000000004', 'a0000000-0000-0000-0000-000000000001',
   'Saber mais sobre o SNIG', NULL,
   'https://snig.dgterritorio.gov.pt/saber-mais', TRUE, 'info', 4, TRUE);

-- SNIC nav items
INSERT INTO info_system_nav_item (id, system_id, title, description, href, is_external, icon_key, display_order, enabled)
VALUES
  ('b0000000-0000-0000-0000-000000000010', 'a0000000-0000-0000-0000-000000000002',
   'Pesquisa de prédios em cadastro', NULL,
   'https://www.dgterritorio.gov.pt/snic/pesquisa-de-predios-em-cadastro', TRUE, 'search', 1, TRUE),

  ('b0000000-0000-0000-0000-000000000011', 'a0000000-0000-0000-0000-000000000002',
   'Sistema Nacional de Informação Cadastral', NULL,
   'https://www.dgterritorio.gov.pt/snic/sistema-nacional-de-informacao-cadastral', TRUE, 'building', 2, TRUE),

  ('b0000000-0000-0000-0000-000000000012', 'a0000000-0000-0000-0000-000000000002',
   'Carta cadastral', NULL,
   'https://www.dgterritorio.gov.pt/snic', TRUE, 'map', 3, TRUE),

  ('b0000000-0000-0000-0000-000000000013', 'a0000000-0000-0000-0000-000000000002',
   'Consulta pública', NULL,
   'https://www.dgterritorio.gov.pt/snic', TRUE, 'eye', 4, TRUE),

  ('b0000000-0000-0000-0000-000000000014', 'a0000000-0000-0000-0000-000000000002',
   'Técnicos de cadastro predial', NULL,
   'https://www.dgterritorio.gov.pt/atividades/regulacao/tecnicos-de-cadastro-predial', TRUE, 'users', 5, TRUE);

-- SNIT nav items
INSERT INTO info_system_nav_item (id, system_id, title, description, href, is_external, icon_key, display_order, enabled)
VALUES
  ('b0000000-0000-0000-0000-000000000020', 'a0000000-0000-0000-0000-000000000003',
   'Instrumentos de Gestão Territorial em curso', NULL,
   'https://pcgt.dgterritorio.gov.pt/lista-procedimentos', TRUE, 'document', 1, TRUE),

  ('b0000000-0000-0000-0000-000000000021', 'a0000000-0000-0000-0000-000000000003',
   'IGT e Reserva Ecológica Nacional', NULL,
   'https://snit-sgt.dgterritorio.gov.pt/', TRUE, 'nature', 2, TRUE),

  ('b0000000-0000-0000-0000-000000000022', 'a0000000-0000-0000-0000-000000000003',
   'Geoportal', NULL,
   'https://snit-mais.dgterritorio.gov.pt/portalsnit/', TRUE, 'globe', 3, TRUE),

  ('b0000000-0000-0000-0000-000000000023', 'a0000000-0000-0000-0000-000000000003',
   'Planta de Localização', NULL,
   'https://snit-mais.dgterritorio.gov.pt/PortalSNITLoc/', TRUE, 'pin', 4, TRUE),

  ('b0000000-0000-0000-0000-000000000024', 'a0000000-0000-0000-0000-000000000003',
   'Planta de Sobreposições', NULL,
   'https://snit-mais.dgterritorio.gov.pt/PortalSobreposicoes/', TRUE, 'layers', 5, TRUE),

  ('b0000000-0000-0000-0000-000000000025', 'a0000000-0000-0000-0000-000000000003',
   'Plataforma Colaborativa de Gestão Territorial (PCGT)', NULL,
   'https://pcgt.dgterritorio.gov.pt/', TRUE, 'users', 6, TRUE),

  ('b0000000-0000-0000-0000-000000000026', 'a0000000-0000-0000-0000-000000000003',
   'Submissão Automática de IGT (SAIGT)', NULL,
   'https://ssaigt.dgterritorio.gov.pt/', TRUE, 'upload', 7, TRUE),

  ('b0000000-0000-0000-0000-000000000027', 'a0000000-0000-0000-0000-000000000003',
   'Áreas Urbanas de Génese Ilegal (si.AUGI)', NULL,
   'https://siaugi.dgterritorio.gov.pt/', TRUE, 'city', 8, TRUE);

-- SMOS nav items
INSERT INTO info_system_nav_item (id, system_id, title, description, href, is_external, icon_key, display_order, enabled)
VALUES
  ('b0000000-0000-0000-0000-000000000030', 'a0000000-0000-0000-0000-000000000004',
   'Sobre o SMOS', NULL,
   'https://smos.dgterritorio.gov.pt/sobre-o-smos', TRUE, 'info', 1, TRUE),

  ('b0000000-0000-0000-0000-000000000031', 'a0000000-0000-0000-0000-000000000004',
   'Produtos', NULL,
   'https://smos.dgterritorio.gov.pt/familias-de-produtos', TRUE, 'layers', 2, TRUE),

  ('b0000000-0000-0000-0000-000000000032', 'a0000000-0000-0000-0000-000000000004',
   'Visualizadores', NULL,
   'https://smos.dgterritorio.gov.pt/visualizadores', TRUE, 'map', 3, TRUE),

  ('b0000000-0000-0000-0000-000000000033', 'a0000000-0000-0000-0000-000000000004',
   'Academia SMOS', NULL,
   'https://smos.dgterritorio.gov.pt/cursos-e-seminarios', TRUE, 'academy', 4, TRUE),

  ('b0000000-0000-0000-0000-000000000034', 'a0000000-0000-0000-0000-000000000004',
   'Biblioteca', NULL,
   'https://smos.dgterritorio.gov.pt/relatorios-e-documentos-tecnicos', TRUE, 'book', 5, TRUE),

  ('b0000000-0000-0000-0000-000000000035', 'a0000000-0000-0000-0000-000000000004',
   'Contactos e FAQ', NULL,
   'https://smos.dgterritorio.gov.pt/formulario-contacto', TRUE, 'mail', 6, TRUE);

-- BNDC nav items
INSERT INTO info_system_nav_item (id, system_id, title, description, href, is_external, icon_key, display_order, enabled)
VALUES
  ('b0000000-0000-0000-0000-000000000040', 'a0000000-0000-0000-0000-000000000005',
   'Cartografia DGT', NULL,
   'https://www.dgterritorio.gov.pt/cartografia', TRUE, 'layers', 1, TRUE),

  ('b0000000-0000-0000-0000-000000000041', 'a0000000-0000-0000-0000-000000000005',
   'Dados Abertos', NULL,
   'https://www.dgterritorio.gov.pt/dados-abertos', TRUE, 'download', 2, TRUE),

  ('b0000000-0000-0000-0000-000000000042', 'a0000000-0000-0000-0000-000000000005',
   'Publicações e documentação', NULL,
   'https://www.dgterritorio.gov.pt/cartografia/cartografia-topografica', TRUE, 'document', 3, TRUE),

  ('b0000000-0000-0000-0000-000000000043', 'a0000000-0000-0000-0000-000000000005',
   'Visualizador', NULL,
   'https://snig.dgterritorio.gov.pt/mapa/snig', TRUE, 'globe', 4, TRUE);

-- InterGeoPT nav items
INSERT INTO info_system_nav_item (id, system_id, title, description, href, is_external, icon_key, display_order, enabled)
VALUES
  ('b0000000-0000-0000-0000-000000000050', 'a0000000-0000-0000-0000-000000000007',
   'Interoperabilidade geográfica', NULL,
   'https://www.dgterritorio.gov.pt', TRUE, 'link', 1, TRUE),

  ('b0000000-0000-0000-0000-000000000051', 'a0000000-0000-0000-0000-000000000007',
   'Dados Abertos', NULL,
   'https://www.dgterritorio.gov.pt/dados-abertos', TRUE, 'database', 2, TRUE),

  ('b0000000-0000-0000-0000-000000000052', 'a0000000-0000-0000-0000-000000000007',
   'Visualizadores', NULL,
   'https://www.dgterritorio.gov.pt/visualizadores', TRUE, 'map', 3, TRUE),

  ('b0000000-0000-0000-0000-000000000053', 'a0000000-0000-0000-0000-000000000007',
   'Loja DGT', NULL,
   'https://www.dgterritorio.gov.pt/loja', TRUE, 'download', 4, TRUE);