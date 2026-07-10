-- V91: Add section field mapping to all system_nav_card CMS slots.
--
-- Each system_nav_card slot now maps a "section" field from the Drupal
-- attributes.field_section path. If the Drupal content type does not yet
-- have this field, the mapping gracefully returns null, placing those
-- items in the default (untitled) group.

-- SNIG nav cards
UPDATE cms_slot SET field_mapping = '{
    "title":       { "source": "attributes.title",                "type": "text"       },
    "description": { "source": "attributes.field_description",    "type": "text"       },
    "href":        { "source": "attributes.field_field_href.uri", "type": "url"        },
    "iconKey":     { "source": "attributes.field_icon_key",       "type": "pipe-after" },
    "isExternal":  { "source": "attributes.field_is_external",   "type": "boolean"    },
    "section":     { "source": "attributes.field_section",        "type": "text"       }
}'::jsonb WHERE slot_id = 'snig-nav-cards';

-- SNIC nav cards
UPDATE cms_slot SET field_mapping = '{
    "title":       { "source": "attributes.title",                "type": "text"       },
    "description": { "source": "attributes.field_description",    "type": "text"       },
    "href":        { "source": "attributes.field_field_href.uri", "type": "url"        },
    "iconKey":     { "source": "attributes.field_icon_key",       "type": "pipe-after" },
    "isExternal":  { "source": "attributes.field_is_external",   "type": "boolean"    },
    "section":     { "source": "attributes.field_section",        "type": "text"       }
}'::jsonb WHERE slot_id = 'snic-nav-cards';

-- SNIT nav cards
UPDATE cms_slot SET field_mapping = '{
    "title":       { "source": "attributes.title",                "type": "text"       },
    "description": { "source": "attributes.field_description",    "type": "text"       },
    "href":        { "source": "attributes.field_field_href.uri", "type": "url"        },
    "iconKey":     { "source": "attributes.field_icon_key",       "type": "pipe-after" },
    "isExternal":  { "source": "attributes.field_is_external",   "type": "boolean"    },
    "section":     { "source": "attributes.field_section",        "type": "text"       }
}'::jsonb WHERE slot_id = 'snit-nav-cards';

-- SMOS nav cards
UPDATE cms_slot SET field_mapping = '{
    "title":       { "source": "attributes.title",                "type": "text"       },
    "description": { "source": "attributes.field_description",    "type": "text"       },
    "href":        { "source": "attributes.field_field_href.uri", "type": "url"        },
    "iconKey":     { "source": "attributes.field_icon_key",       "type": "pipe-after" },
    "isExternal":  { "source": "attributes.field_is_external",   "type": "boolean"    },
    "section":     { "source": "attributes.field_section",        "type": "text"       }
}'::jsonb WHERE slot_id = 'smos-nav-cards';

-- BNDC nav cards
UPDATE cms_slot SET field_mapping = '{
    "title":       { "source": "attributes.title",                "type": "text"       },
    "description": { "source": "attributes.field_description",    "type": "text"       },
    "href":        { "source": "attributes.field_field_href.uri", "type": "url"        },
    "iconKey":     { "source": "attributes.field_icon_key",       "type": "pipe-after" },
    "isExternal":  { "source": "attributes.field_is_external",   "type": "boolean"    },
    "section":     { "source": "attributes.field_section",        "type": "text"       }
}'::jsonb WHERE slot_id = 'bndc-nav-cards';

-- InterGeoPT nav cards
UPDATE cms_slot SET field_mapping = '{
    "title":       { "source": "attributes.title",                "type": "text"       },
    "description": { "source": "attributes.field_description",    "type": "text"       },
    "href":        { "source": "attributes.field_field_href.uri", "type": "url"        },
    "iconKey":     { "source": "attributes.field_icon_key",       "type": "pipe-after" },
    "isExternal":  { "source": "attributes.field_is_external",   "type": "boolean"    },
    "section":     { "source": "attributes.field_section",        "type": "text"       }
}'::jsonb WHERE slot_id = 'intergeopt-nav-cards';