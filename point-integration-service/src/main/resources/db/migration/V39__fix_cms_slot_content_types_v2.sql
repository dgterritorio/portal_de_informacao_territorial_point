-- Fix CMS slot content types based on /jsonapi/ discovery output.
--
-- The Drupal instance exposes:
--   node--news    → node/news      (custom content type for news articles)
--   node--faq     → node/faq       (correct, no change needed)
--   node--article → node/article   (standard Drupal article, not used for news here)
--
-- V38 wrongly changed news → node/article; revert to node/news.
--
-- menu-main: menu items in Drupal JSON:API live under
--   menu_link_content/menu_link_content, not the fictional menu_items/main.
--   Filter by menu name is applied via the field mapping / sort, not the URL path.

UPDATE cms_slot
SET content_type = 'node/news'
WHERE slot_id = 'news';

UPDATE cms_slot
SET content_type = 'menu_link_content/menu_link_content',
    sort_param    = 'weight'
WHERE slot_id = 'menu-main';

