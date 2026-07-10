-- V70: Add Drupal JSON:API NID range filters to each system_nav_card slot.
--
-- The DGT Drupal instance exposes all 31 system_nav_card nodes under a single
-- content type.  Without per-system filtering every slot would return all 31
-- cards, causing every information-system page to show the same set of cards.
--
-- Drupal JSON:API does not support a native BETWEEN operator, so we emulate it
-- with two conditions (>= min, <= max) joined by an AND group.
--
-- NID ranges (verified against the live API):
--   SNIG      : 2331 – 2334
--   SNIC      : 2335 – 2339
--   SNIT      : 2340 – 2347
--   SMOS      : 2348 – 2353
--   BNDC      : 2354 – 2357
--   InterGeoPT: 2358 – 2361

-- SNIG (NIDs 2331–2334)
UPDATE cms_slot SET query_filters = '{
  "filter[nid-range][group][conjunction]":  "AND",
  "filter[nid-min][condition][path]":        "drupal_internal__nid",
  "filter[nid-min][condition][operator]":    ">=",
  "filter[nid-min][condition][value]":       "2331",
  "filter[nid-min][condition][memberOf]":    "nid-range",
  "filter[nid-max][condition][path]":        "drupal_internal__nid",
  "filter[nid-max][condition][operator]":    "<=",
  "filter[nid-max][condition][value]":       "2334",
  "filter[nid-max][condition][memberOf]":    "nid-range"
}'::jsonb WHERE slot_id = 'snig-nav-cards';

-- SNIC (NIDs 2335–2339)
UPDATE cms_slot SET query_filters = '{
  "filter[nid-range][group][conjunction]":  "AND",
  "filter[nid-min][condition][path]":        "drupal_internal__nid",
  "filter[nid-min][condition][operator]":    ">=",
  "filter[nid-min][condition][value]":       "2335",
  "filter[nid-min][condition][memberOf]":    "nid-range",
  "filter[nid-max][condition][path]":        "drupal_internal__nid",
  "filter[nid-max][condition][operator]":    "<=",
  "filter[nid-max][condition][value]":       "2339",
  "filter[nid-max][condition][memberOf]":    "nid-range"
}'::jsonb WHERE slot_id = 'snic-nav-cards';

-- SNIT (NIDs 2340–2347)
UPDATE cms_slot SET query_filters = '{
  "filter[nid-range][group][conjunction]":  "AND",
  "filter[nid-min][condition][path]":        "drupal_internal__nid",
  "filter[nid-min][condition][operator]":    ">=",
  "filter[nid-min][condition][value]":       "2340",
  "filter[nid-min][condition][memberOf]":    "nid-range",
  "filter[nid-max][condition][path]":        "drupal_internal__nid",
  "filter[nid-max][condition][operator]":    "<=",
  "filter[nid-max][condition][value]":       "2347",
  "filter[nid-max][condition][memberOf]":    "nid-range"
}'::jsonb WHERE slot_id = 'snit-nav-cards';

-- SMOS (NIDs 2348–2353)
UPDATE cms_slot SET query_filters = '{
  "filter[nid-range][group][conjunction]":  "AND",
  "filter[nid-min][condition][path]":        "drupal_internal__nid",
  "filter[nid-min][condition][operator]":    ">=",
  "filter[nid-min][condition][value]":       "2348",
  "filter[nid-min][condition][memberOf]":    "nid-range",
  "filter[nid-max][condition][path]":        "drupal_internal__nid",
  "filter[nid-max][condition][operator]":    "<=",
  "filter[nid-max][condition][value]":       "2353",
  "filter[nid-max][condition][memberOf]":    "nid-range"
}'::jsonb WHERE slot_id = 'smos-nav-cards';

-- BNDC (NIDs 2354–2357)
UPDATE cms_slot SET query_filters = '{
  "filter[nid-range][group][conjunction]":  "AND",
  "filter[nid-min][condition][path]":        "drupal_internal__nid",
  "filter[nid-min][condition][operator]":    ">=",
  "filter[nid-min][condition][value]":       "2354",
  "filter[nid-min][condition][memberOf]":    "nid-range",
  "filter[nid-max][condition][path]":        "drupal_internal__nid",
  "filter[nid-max][condition][operator]":    "<=",
  "filter[nid-max][condition][value]":       "2357",
  "filter[nid-max][condition][memberOf]":    "nid-range"
}'::jsonb WHERE slot_id = 'bndc-nav-cards';

-- InterGeoPT (NIDs 2358–2361)
UPDATE cms_slot SET query_filters = '{
  "filter[nid-range][group][conjunction]":  "AND",
  "filter[nid-min][condition][path]":        "drupal_internal__nid",
  "filter[nid-min][condition][operator]":    ">=",
  "filter[nid-min][condition][value]":       "2358",
  "filter[nid-min][condition][memberOf]":    "nid-range",
  "filter[nid-max][condition][path]":        "drupal_internal__nid",
  "filter[nid-max][condition][operator]":    "<=",
  "filter[nid-max][condition][value]":       "2361",
  "filter[nid-max][condition][memberOf]":    "nid-range"
}'::jsonb WHERE slot_id = 'intergeopt-nav-cards';