-- Store the original Drupal rendered URL so the backoffice can link to the source page.
ALTER TABLE cms_page ADD COLUMN source_url VARCHAR(2048);
