-- V60: Add image field mapping to the dgt-article CMS slot.
-- The dgt-article slot consumes node/article from the DGT Drupal instance,
-- which has a field_image relationship. Adding this mapping enables the
-- dedicated image field in the API response.
--
-- This mirrors the image mapping already present in the dgt-news slot (V41).

UPDATE cms_slot
SET field_mapping = field_mapping || '{"image": {"source": "relationships.field_image", "type": "image"}}'::jsonb
WHERE slot_id = 'dgt-article'
  AND NOT field_mapping ? 'image';