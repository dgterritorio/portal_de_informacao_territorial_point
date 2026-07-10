-- DGT verification item #1: Replace "Explorador de pesquisa territorial" with
-- "Explore regulamentos de planos territoriais" in the IntelIGT menu description
UPDATE info_system
SET menu_description = 'Explore regulamentos de planos territoriais',
    full_name        = 'Explore regulamentos de planos territoriais'
WHERE slug = 'intelligt';