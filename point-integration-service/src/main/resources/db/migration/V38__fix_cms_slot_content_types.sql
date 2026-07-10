-- Fix CMS slot content types to match the actual Drupal 11 instance.
--
-- homepage-stats: the "homepage_stat" custom content type does not exist in the
--   default Drupal installation. Disable this slot until the content type is created
--   and configured in Drupal.
--
-- news: Drupal's built-in content type machine name is "article", not "news".
--   The JSON:API path is therefore node/article.
--
-- faq / menu-main: left as-is — these are custom types that the Drupal admin
--   should create; they will return empty items gracefully until then.

UPDATE cms_slot
SET enabled      = false,
    content_type = 'node/homepage-stat'  -- corrected hyphen; re-enable once type is created in Drupal
WHERE slot_id = 'homepage-stats';

UPDATE cms_slot
SET content_type = 'node/article'
WHERE slot_id = 'news';

