-- Allow users to subscribe to changes in a specific RNDG catalog record (by UUID),
-- rather than only by topic category / INSPIRE theme.
-- When rndg_entry_uuid is set the alert fires only when that exact record changes.

ALTER TABLE user_alerts
    ADD COLUMN IF NOT EXISTS rndg_entry_uuid VARCHAR(200);

CREATE INDEX IF NOT EXISTS idx_user_alerts_rndg_entry_uuid
    ON user_alerts (rndg_entry_uuid)
    WHERE rndg_entry_uuid IS NOT NULL;

COMMENT ON COLUMN user_alerts.rndg_entry_uuid IS
    'For RNDG_CATALOG_UPDATE alerts: GeoNetwork UUID of the specific catalog record to watch. '
    'When set, topicCat and inspireThemeUri are ignored — only this exact record triggers the alert.';

