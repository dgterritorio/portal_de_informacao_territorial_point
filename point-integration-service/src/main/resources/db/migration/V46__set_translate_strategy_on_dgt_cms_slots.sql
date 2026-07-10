-- Enable automatic PT→EN translation for the two DGT CMS slots that are
-- authored exclusively in Portuguese. Setting langcode_strategy = 'translate'
-- instructs GenericCmsService to always fetch PT content from Drupal and run
-- it through TranslationPort before returning it to the client.
UPDATE cms_slot
SET langcode_strategy = 'translate'
WHERE slot_id IN ('dgt-news', 'dgt-indicadores');

