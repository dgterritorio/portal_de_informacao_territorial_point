-- V72: Add the missing active 'snic' info_system row.
--
-- The V69 migration tried to link slug='snic' to the 'snic-nav-cards' slot,
-- but no active info_system row with slug='snic' existed — only 'snicOLD'
-- (which is disabled). This migration creates the active SNIC entry.
-- Uses ON CONFLICT to be idempotent in case the row was already inserted
-- via direct SQL fix before this migration runs.

INSERT INTO info_system (id, slug, acronym, full_name, description, system_url, logo_src, icon_key, menu_description, menu_order, menu_enabled, page_enabled, slot_id, created_at, updated_at)
VALUES (
    gen_random_uuid(),
    'snic',
    'SNIC',
    'Sistema Nacional de Informação Cadastral',
    'O SNIC suporta a execução, integração e conservação do cadastro predial em Portugal, disponibilizando serviços de consulta e gestão de informação sobre prédios cadastrados.',
    'https://www.dgterritorio.gov.pt/snic',
    '',
    '',
    'Sistema Nacional de Informação Cadastral',
    2,
    true,
    true,
    'snic-nav-cards',
    now(),
    now()
) ON CONFLICT (slug) DO NOTHING;