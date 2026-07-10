-- V87: Update SNIC nav cards to match DGT Drupal configuration changes.
--
-- DGT updated the SNIC system_nav_card entries in their Drupal CMS:
--   1. Changed URLs on 4 of the 5 existing entries (NIDs 2335, 2336, 2338, 2339)
--   2. Added 7 new entries (NIDs 2387–2393)
--   3. "Carta cadastral" (NID 2337) has a duplicate URL with "Sistema Nacional de
--      Informação Cadastral" (NID 2336), both pointing to
--      https://www.dgterritorio.gov.pt/snic — so NID 2337 is excluded.
--
-- This migration:
--   A) Updates the snic-nav-cards CMS slot query_filters to include both NID ranges
--      (2335–2339 and 2387–2393) using a Drupal JSON:API OR group, AND excludes NID 2337.
--   B) Updates the 4 changed URLs in the database fallback nav items.
--   C) Disables the "Carta cadastral" fallback nav item (duplicate URL).
--   D) Inserts 7 new fallback nav items for the new SNIC entries.
--
-- Verified against: https://www.dgterritorio.gov.pt/jsonapi/node/system_nav_card
-- Last verified: 2026-06-22

-- ═══════════════════════════════════════════════════════════════════════════
-- A) Update CMS slot query_filters for snic-nav-cards
-- ═══════════════════════════════════════════════════════════════════════════
--
-- The original filter only covered NIDs 2335–2339. The 7 new entries have
-- NIDs 2387–2393, which fall outside that range. We use a Drupal JSON:API
-- OR group to combine two AND sub-groups (one per range), wrapped in a
-- top-level AND group that also excludes NID 2337 (Carta cadastral —
-- duplicate URL with NID 2336).
--
-- Structure:
--   AND group "snic-and"
--     ├── OR group "snic-or" (member of snic-and)
--     │     ├── AND group "range1" (member of snic-or)
--     │     │     ├── nid >= 2335
--     │     │     └── nid <= 2339
--     │     └── AND group "range2" (member of snic-or)
--     │           ├── nid >= 2387
--     │           └── nid <= 2393
--     └── nid <> 2337 (member of snic-and, excludes "Carta cadastral")

UPDATE cms_slot SET query_filters = '{
  "filter[snic-and][group][conjunction]":  "AND",
  "filter[snic-or][group][conjunction]":   "OR",
  "filter[snic-or][group][memberOf]":      "snic-and",
  "filter[range1][group][conjunction]":     "AND",
  "filter[range1][group][memberOf]":       "snic-or",
  "filter[nid-min1][condition][path]":      "drupal_internal__nid",
  "filter[nid-min1][condition][operator]":  ">=",
  "filter[nid-min1][condition][value]":     "2335",
  "filter[nid-min1][condition][memberOf]":  "range1",
  "filter[nid-max1][condition][path]":      "drupal_internal__nid",
  "filter[nid-max1][condition][operator]":  "<=",
  "filter[nid-max1][condition][value]":     "2339",
  "filter[nid-max1][condition][memberOf]":  "range1",
  "filter[range2][group][conjunction]":     "AND",
  "filter[range2][group][memberOf]":       "snic-or",
  "filter[nid-min2][condition][path]":      "drupal_internal__nid",
  "filter[nid-min2][condition][operator]":  ">=",
  "filter[nid-min2][condition][value]":     "2387",
  "filter[nid-min2][condition][memberOf]":  "range2",
  "filter[nid-max2][condition][path]":      "drupal_internal__nid",
  "filter[nid-max2][condition][operator]":  "<=",
  "filter[nid-max2][condition][value]":     "2393",
  "filter[nid-max2][condition][memberOf]":  "range2",
  "filter[nid-exclude][condition][path]":      "drupal_internal__nid",
  "filter[nid-exclude][condition][operator]":   "<>",
  "filter[nid-exclude][condition][value]":      "2337",
  "filter[nid-exclude][condition][memberOf]":   "snic-and"
}'::jsonb WHERE slot_id = 'snic-nav-cards';

-- ═══════════════════════════════════════════════════════════════════════════
-- B) Update existing SNIC fallback nav item URLs (changed by DGT)
-- ═══════════════════════════════════════════════════════════════════════════
--
-- These database items serve as fallback when the CMS slot is unreachable.
-- The URLs must match the current DGT Drupal content.

-- NID 2335: "Pesquisa de prédios em cadastro" — URL changed from
--   https://www.dgterritorio.gov.pt/snic/pesquisa-de-predios-em-cadastro
--   to https://snic.dgterritorio.gov.pt/visualizadorCadastro
UPDATE info_system_nav_item SET href = 'https://snic.dgterritorio.gov.pt/visualizadorCadastro',
                                updated_at = now()
WHERE id = 'b0000000-0000-0000-0000-000000000010';

-- NID 2336: "Sistema Nacional de Informação Cadastral" — URL changed from
--   https://www.dgterritorio.gov.pt/snic/sistema-nacional-de-informacao-cadastral
--   to https://www.dgterritorio.gov.pt/snic
UPDATE info_system_nav_item SET href = 'https://www.dgterritorio.gov.pt/snic',
                                updated_at = now()
WHERE id = 'b0000000-0000-0000-0000-000000000011';

-- NID 2338: "Consulta pública" — URL changed from
--   https://www.dgterritorio.gov.pt/snic
--   to https://snic.dgterritorio.gov.pt/CNP/
UPDATE info_system_nav_item SET href = 'https://snic.dgterritorio.gov.pt/CNP/',
                                updated_at = now()
WHERE id = 'b0000000-0000-0000-0000-000000000013';

-- NID 2339: "Técnicos de cadastro predial" — URL changed from
--   https://www.dgterritorio.gov.pt/atividades/regulacao/tecnicos-de-cadastro-predial
--   to https://snic.dgterritorio.gov.pt/TCP
UPDATE info_system_nav_item SET href = 'https://snic.dgterritorio.gov.pt/TCP',
                                updated_at = now()
WHERE id = 'b0000000-0000-0000-0000-000000000014';

-- ═══════════════════════════════════════════════════════════════════════════
-- C) Disable "Carta cadastral" fallback nav item (NID 2337)
-- ═══════════════════════════════════════════════════════════════════════════
--
-- NID 2337 "Carta cadastral" has the same URL as NID 2336 "Sistema Nacional
-- de Informação Cadastral" (both point to https://www.dgterritorio.gov.pt/snic),
-- making it a duplicate. It is excluded from the CMS slot filter above and
-- disabled in the fallback data.

UPDATE info_system_nav_item SET enabled = FALSE,
                                updated_at = now()
WHERE id = 'b0000000-0000-0000-0000-000000000012';

-- ═══════════════════════════════════════════════════════════════════════════
-- D) Insert 7 new SNIC fallback nav items (new entries from DGT)
-- ═══════════════════════════════════════════════════════════════════════════
--
-- DGT added 7 new system_nav_card nodes (NIDs 2387–2393) for SNIC.
-- These are inserted as fallback data; the CMS slot (updated above) is the
-- primary source. icon_key values use the short form (after the pipe) that
-- the pipe-after field mapping extracts from Drupal's "key|label" format.

INSERT INTO info_system_nav_item (id, system_id, title, description, href, is_external, icon_key, display_order, enabled)
VALUES
  -- NID 2387: Execução simples de cadastro predial
  (gen_random_uuid(),
   (SELECT id FROM info_system WHERE slug = 'snic'),
   'Execução simples de cadastro predial', NULL,
   'https://snic.dgterritorio.gov.pt/ESC/', TRUE, 'building', 6, TRUE),

  -- NID 2388: Integração de cadastro predial
  (gen_random_uuid(),
   (SELECT id FROM info_system WHERE slug = 'snic'),
   'Integração de cadastro predial', NULL,
   'https://snic.dgterritorio.gov.pt/INT/', TRUE, 'building', 7, TRUE),

  -- NID 2389: Conservação de cadastro predial
  (gen_random_uuid(),
   (SELECT id FROM info_system WHERE slug = 'snic'),
   'Conservação de cadastro predial', NULL,
   'https://snic.dgterritorio.gov.pt/CNS', TRUE, 'building', 8, TRUE),

  -- NID 2390: Atos e negócios jurídicos relativos a prédios cadastrados
  (gen_random_uuid(),
   (SELECT id FROM info_system WHERE slug = 'snic'),
   'Atos e negócios jurídicos relativos a prédios cadastrados', NULL,
   'https://www.dgterritorio.gov.pt/snic/transformacao-fundiaria', TRUE, 'document', 9, TRUE),

  -- NID 2391: Apoio à decisão sobre o fracionamento
  (gen_random_uuid(),
   (SELECT id FROM info_system WHERE slug = 'snic'),
   'Apoio à decisão sobre o fracionamento', NULL,
   'https://snic.dgterritorio.gov.pt/apoioFracionamento', TRUE, 'document', 10, TRUE),

  -- NID 2392: Entidades de Cadastro Predial Pessoas coletivas
  (gen_random_uuid(),
   (SELECT id FROM info_system WHERE slug = 'snic'),
   'Entidades de Cadastro Predial Pessoas coletivas', NULL,
   'https://snic.dgterritorio.gov.pt/ECC', TRUE, 'building', 11, TRUE),

  -- NID 2393: Entidades formadoras de cadastro predial
  (gen_random_uuid(),
   (SELECT id FROM info_system WHERE slug = 'snic'),
   'Entidades formadoras de cadastro predial', NULL,
   'https://snic.dgterritorio.gov.pt/EFC', TRUE, 'building', 12, TRUE);