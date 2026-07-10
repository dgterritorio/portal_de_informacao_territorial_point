-- V88: Insert the 4 missing original SNIC fallback nav items.
--
-- The original 5 SNIC nav items (IDs b0000000-...-000000000010 through ...000000000014)
-- were cascade-deleted when the old SNIC info_system row was removed. V87 tried to
-- UPDATE them but they no longer existed, so those statements were no-ops.
--
-- V87 section D successfully inserted 7 new nav items (NIDs 2387-2393) with
-- display_order 6-12. This migration re-inserts the 4 still-relevant original items
-- (NIDs 2335, 2336, 2338, 2339) with their UPDATED URLs as determined by DGT.
--
-- NID 2337 "Carta cadastral" is intentionally excluded because it has a duplicate
-- URL with NID 2336 (both point to https://www.dgterritorio.gov.pt/snic).
--
-- Uses WHERE NOT EXISTS to prevent duplicate inserts if the data was already
-- applied manually before this migration runs.

INSERT INTO info_system_nav_item (id, system_id, title, description, href, is_external, icon_key, display_order, enabled)
SELECT gen_random_uuid(),
       (SELECT id FROM info_system WHERE slug = 'snic'),
       'Pesquisa de prédios em cadastro', NULL,
       'https://snic.dgterritorio.gov.pt/visualizadorCadastro', TRUE, 'search', 1, TRUE
WHERE NOT EXISTS (
    SELECT 1 FROM info_system_nav_item
    WHERE system_id = (SELECT id FROM info_system WHERE slug = 'snic')
      AND title = 'Pesquisa de prédios em cadastro'
      AND href = 'https://snic.dgterritorio.gov.pt/visualizadorCadastro'
);

INSERT INTO info_system_nav_item (id, system_id, title, description, href, is_external, icon_key, display_order, enabled)
SELECT gen_random_uuid(),
       (SELECT id FROM info_system WHERE slug = 'snic'),
       'Sistema Nacional de Informação Cadastral', NULL,
       'https://www.dgterritorio.gov.pt/snic', TRUE, 'building', 2, TRUE
WHERE NOT EXISTS (
    SELECT 1 FROM info_system_nav_item
    WHERE system_id = (SELECT id FROM info_system WHERE slug = 'snic')
      AND title = 'Sistema Nacional de Informação Cadastral'
      AND href = 'https://www.dgterritorio.gov.pt/snic'
);

INSERT INTO info_system_nav_item (id, system_id, title, description, href, is_external, icon_key, display_order, enabled)
SELECT gen_random_uuid(),
       (SELECT id FROM info_system WHERE slug = 'snic'),
       'Consulta pública', NULL,
       'https://snic.dgterritorio.gov.pt/CNP/', TRUE, 'eye', 4, TRUE
WHERE NOT EXISTS (
    SELECT 1 FROM info_system_nav_item
    WHERE system_id = (SELECT id FROM info_system WHERE slug = 'snic')
      AND title = 'Consulta pública'
      AND href = 'https://snic.dgterritorio.gov.pt/CNP/'
);

INSERT INTO info_system_nav_item (id, system_id, title, description, href, is_external, icon_key, display_order, enabled)
SELECT gen_random_uuid(),
       (SELECT id FROM info_system WHERE slug = 'snic'),
       'Técnicos de cadastro predial', NULL,
       'https://snic.dgterritorio.gov.pt/TCP', TRUE, 'users', 5, TRUE
WHERE NOT EXISTS (
    SELECT 1 FROM info_system_nav_item
    WHERE system_id = (SELECT id FROM info_system WHERE slug = 'snic')
      AND title = 'Técnicos de cadastro predial'
      AND href = 'https://snic.dgterritorio.gov.pt/TCP'
);