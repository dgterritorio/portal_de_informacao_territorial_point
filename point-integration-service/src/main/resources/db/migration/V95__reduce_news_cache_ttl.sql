-- V95: Reduce cache TTL for news-related CMS slots to make published content
-- visible on PoInT more quickly (DGT verification item #17).
--
-- Previous values (from V49):
--   dgt-news          | 3600 s (1 h)  →  300 s (5 min)
--   dgt-article       | (default 300) →  300 s (5 min)  — ensure explicit value
--
-- The dgt-news slot was caching for 1 hour, which meant news published in Drupal
-- could take up to 60 minutes to appear on PoInT. Reducing to 5 minutes provides
-- near-immediate visibility while still protecting Drupal from excessive requests.

UPDATE cms_slot SET cache_ttl_seconds = 300 WHERE slot_id = 'dgt-news';
UPDATE cms_slot SET cache_ttl_seconds = 300 WHERE slot_id = 'dgt-article';