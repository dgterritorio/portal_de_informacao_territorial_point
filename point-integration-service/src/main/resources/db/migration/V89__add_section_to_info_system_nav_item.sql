-- V89: Add nullable section column to info_system_nav_item.
--
-- The section field allows nav items to be visually grouped under labeled
-- separators on information system pages. Items with section = NULL belong
-- to the default (untitled) group displayed first; items with a section
-- value get a separator heading rendered before their group.
--
-- This is a generic mechanism available to all info systems, not just SNIC.

ALTER TABLE info_system_nav_item ADD COLUMN section VARCHAR(500);

COMMENT ON COLUMN info_system_nav_item.section IS 'Optional section label for grouping nav items under a separator heading; NULL = default/untitled group';