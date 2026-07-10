-- Fix BDNC naming: correct acronym from BNDC to BDNC and full_name from
-- "Base Nacional de Dados Cartográficos" to "Base de Dados Nacional de Cartografia"
-- to match the official designation used in the header and catalog resources.
-- Slug is renamed from 'bndc' to 'bdnc' in V86.

UPDATE info_system
SET acronym         = 'BDNC',
    full_name       = 'Base de Dados Nacional de Cartografia',
    menu_description = 'Base de Dados Nacional de Cartografia',
    description     = 'A BDNC é a base de dados nacional de cartografia, disponibilizando cartografia topográfica oficial e homologada para múltiplas escalas e utilizações.'
WHERE slug = 'bndc';
