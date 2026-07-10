-- Remove the 'image' field mapping entry from the dgt-page slot.
-- node/page in DGT Drupal does NOT have a 'field_image' relationship;
-- including it causes a 400 Bad Request from the JSON:API endpoint.
-- Only node/biografia (and similar) have field_image.
UPDATE cms_slot
SET field_mapping = field_mapping - 'image'
WHERE slot_id = 'dgt-page'
  AND field_mapping ? 'image';
