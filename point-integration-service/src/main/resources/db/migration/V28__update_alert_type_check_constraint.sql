-- Add RNDG_CATALOG_UPDATE to the allowed alert_type values
ALTER TABLE user_alerts DROP CONSTRAINT chk_alert_type;
ALTER TABLE user_alerts ADD CONSTRAINT chk_alert_type
    CHECK (alert_type IN ('DATA_SERVICE_UPDATE', 'THEME_PUBLICATION', 'RNDG_CATALOG_UPDATE'));

