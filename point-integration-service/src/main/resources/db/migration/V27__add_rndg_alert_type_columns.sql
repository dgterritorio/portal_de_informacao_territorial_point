-- Add RNDG subscription columns to user_alerts
ALTER TABLE user_alerts ADD COLUMN IF NOT EXISTS topic_cat VARCHAR(100);
ALTER TABLE user_alerts ADD COLUMN IF NOT EXISTS inspire_theme_uri VARCHAR(200);

