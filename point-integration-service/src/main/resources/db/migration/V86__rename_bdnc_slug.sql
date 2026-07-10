-- Rename BDNC slug from 'bndc' to 'bdnc' for consistency with the acronym.
-- Also renames the CMS slot_id and updates sistema_fonte array values.

UPDATE info_system
SET slug    = 'bdnc',
    slot_id = 'bdnc-nav-cards'
WHERE slug = 'bndc';

UPDATE cms_slot
SET slot_id = 'bdnc-nav-cards'
WHERE slot_id = 'bndc-nav-cards';

UPDATE catalog_resources
SET sistema_fonte = array_replace(sistema_fonte, 'bndc', 'bdnc')
WHERE 'bndc' = ANY(sistema_fonte);
