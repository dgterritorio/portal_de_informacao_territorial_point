-- V49: Update CMS slot cache TTLs to match the desired per-content-type policy.
--
-- Slot              | Old TTL  | New TTL  | Rationale
-- ------------------|----------|----------|----------------------------------
-- menu-main         |  600 s   | 86400 s  | Menu rarely changes (24 h)
-- faq               | 3600 s   | 172800 s | FAQ is very stable (48 h)
-- dgt-news          |  300 s   |  3600 s  | News updated hourly (1 h)
-- dgt-indicadores   | 3600 s   | 21600 s  | Indicators updated daily (6 h)

UPDATE cms_slot SET cache_ttl_seconds = 86400  WHERE slot_id = 'menu-main';
UPDATE cms_slot SET cache_ttl_seconds = 172800 WHERE slot_id = 'faq';
UPDATE cms_slot SET cache_ttl_seconds = 3600   WHERE slot_id = 'dgt-news';
UPDATE cms_slot SET cache_ttl_seconds = 21600  WHERE slot_id = 'dgt-indicadores';

