-- V69: Link each information system to its CMS slot for nav card content.
--
-- Each info_system now gets a slot_id pointing to the corresponding CMS slot
-- created in V68. This activates the hybrid DB+CMS nav card merge in
-- InfoSystemService.buildDetailWithCmsNavItems().
--
-- InteliGT is intentionally excluded — it had no nav cards in the original
-- hardcoded pages and does not need CMS-driven cards.

UPDATE info_system SET slot_id = 'snig-nav-cards'       WHERE slug = 'snig';
UPDATE info_system SET slot_id = 'snic-nav-cards'       WHERE slug = 'snic';
UPDATE info_system SET slot_id = 'snit-nav-cards'       WHERE slug = 'snit';
UPDATE info_system SET slot_id = 'smos-nav-cards'       WHERE slug = 'smos';
UPDATE info_system SET slot_id = 'bndc-nav-cards'       WHERE slug = 'bndc';
UPDATE info_system SET slot_id = 'intergeopt-nav-cards' WHERE slug = 'intergeopt';