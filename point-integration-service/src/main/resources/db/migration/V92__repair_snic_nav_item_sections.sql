-- V92: Repair SNIC nav item sections (clear all, then set only for display_order >= 5)
-- This is a repair migration to fix the V90 checksum mismatch issue
UPDATE info_system_nav_item SET section = NULL, updated_at = now()
WHERE system_id = (SELECT id FROM info_system WHERE slug = 'snic') AND section IS NOT NULL;

UPDATE info_system_nav_item SET section = 'Atividades de Cadastro Predial', updated_at = now()
WHERE system_id = (SELECT id FROM info_system WHERE slug = 'snic')
  AND display_order >= 5;
