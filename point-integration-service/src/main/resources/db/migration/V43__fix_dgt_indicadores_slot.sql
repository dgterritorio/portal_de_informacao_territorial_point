-- V43: Fix the dgt-indicadores slot to use node/indicador_pagina_inicial
--
-- The previous V42 migration pointed at node/indicador (378 generic observatory
-- indicators).  The correct source for the homepage stat cards is
-- node/indicador_pagina_inicial, a small set of 4 curated nodes whose fields are:
--
--   attributes.field_valor      → value  (integer, e.g. 2981)
--   attributes.body.value       → label  (HTML, e.g. "<p>Planos territoriais…</p>")
--
-- sort_param = 'created' returns the nodes in authoring order (oldest first),
-- which matches the intended display sequence on the homepage.

UPDATE cms_slot
SET
    content_type  = 'node/indicador_pagina_inicial',
    field_mapping = '{
        "value": { "source": "attributes.field_valor",      "type": "text" },
        "label": { "source": "attributes.body.value",       "type": "html" }
    }'::jsonb,
    sort_param    = 'created'
WHERE slot_id = 'dgt-indicadores';

