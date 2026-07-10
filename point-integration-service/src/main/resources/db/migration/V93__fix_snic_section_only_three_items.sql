-- V93: Fix SNIC section assignments — only 3 specific items should have a section.
--
-- Previous migrations (V90, V92) assigned the section "Atividades de Cadastro Predial"
-- to all SNIC nav items with display_order >= 5 (8 items). The correct behavior is that
-- only these 3 items should have the section:
--
--   1. "Técnicos de cadastro predial"           (display_order 5)
--   2. "Entidades de Cadastro Predial Pessoas coletivas" (display_order 11)
--   3. "Entidades formadoras de cadastro predial"        (display_order 12)
--
-- All other SNIC nav items should have section = NULL.

-- Step 1: Clear section from ALL SNIC nav items
UPDATE info_system_nav_item
SET section = NULL,
    updated_at = now()
WHERE system_id = (SELECT id FROM info_system WHERE slug = 'snic')
  AND section IS NOT NULL;

-- Step 2: Set section only for the 3 specific items
UPDATE info_system_nav_item
SET section = 'Atividades de Cadastro Predial',
    updated_at = now()
WHERE system_id = (SELECT id FROM info_system WHERE slug = 'snic')
  AND title IN (
    'Técnicos de cadastro predial',
    'Entidades de Cadastro Predial Pessoas coletivas',
    'Entidades formadoras de cadastro predial'
  );
