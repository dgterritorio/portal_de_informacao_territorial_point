-- Fix logo_src paths to match the actual filenames in public/images/logos/.
-- The seed (V63) referenced wrong version numbers and one wrong acronym (BNDC vs BDNC).

UPDATE info_system SET logo_src = '/images/logos/SNIG Ativo 11@300x.png'     WHERE slug = 'snig';
UPDATE info_system SET logo_src = '/images/logos/SNIC Ativo 19@300x.png'     WHERE slug = 'snic';
UPDATE info_system SET logo_src = '/images/logos/SNIT Ativo 19@300x.png'     WHERE slug = 'snit';
UPDATE info_system SET logo_src = '/images/logos/SMOS Ativo 11@300x.png'     WHERE slug = 'smos';
UPDATE info_system SET logo_src = '/images/logos/BDNC Ativo 19@300x.png'     WHERE slug = 'bndc';
UPDATE info_system SET logo_src = '/images/logos/InterGeo Ativo 19@300x.png' WHERE slug = 'intergeopt';
