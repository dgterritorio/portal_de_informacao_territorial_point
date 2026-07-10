-- Add optional item_id column to cms_page.
-- When set, the page renders a single Drupal node instead of a list.
ALTER TABLE cms_page ADD COLUMN item_id VARCHAR(255);
