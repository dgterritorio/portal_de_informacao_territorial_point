-- Add language strategy to cms_slot.
--
-- langcode_strategy controls how the Drupal filter[langcode] parameter is applied:
--
--   NULL or 'passthrough' → use whatever lang the API caller sends (current default behaviour)
--   'none'                → never send filter[langcode] (language-neutral content, e.g. langcode=und)
--   any other value       → always use that exact langcode, e.g. 'pt', 'en' (pinned language)
--
-- All existing slots are set to 'none' because the Drupal instance uses
-- language-neutral nodes (langcode=und), so passing filter[langcode]=pt returns zero results.

ALTER TABLE cms_slot
    ADD COLUMN IF NOT EXISTS langcode_strategy VARCHAR(20) DEFAULT NULL;

UPDATE cms_slot SET langcode_strategy = 'none';

