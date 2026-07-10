-- V47: Correct the langcode_strategy for auto-translated CMS slots.
--
-- V46 set langcode_strategy = 'translate', which caused GenericCmsService to send
-- filter[langcode]=pt to Drupal. DGT content is tagged langcode=pt-pt, so the filter
-- returned zero results for both PT and EN requests.
--
-- The format 'translate:<source_langcode>' tells GenericCmsService to always fetch
-- content from Drupal using <source_langcode> and auto-translate the result to the
-- requested language using TranslationPort.
UPDATE cms_slot
SET langcode_strategy = 'translate:pt-pt'
WHERE slot_id IN ('dgt-news', 'dgt-indicadores');

