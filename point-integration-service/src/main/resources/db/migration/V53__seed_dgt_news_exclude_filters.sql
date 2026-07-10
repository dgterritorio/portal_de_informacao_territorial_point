-- Seed exclude_filters for dgt-news slot to filter out Avisos and Legislação items.
-- Rule 1: title eq "AVISO"  — removes Aviso nodes
-- Rule 2: image contains "Legislação" — removes Legislação image-based items (URL-decoded before comparison)
UPDATE cms_slot
SET exclude_filters = '[{"field":"title","operator":"eq","value":"AVISO"},{"field":"image","operator":"contains","value":"Legislação"}]'::jsonb
WHERE slot_id = 'dgt-news';
