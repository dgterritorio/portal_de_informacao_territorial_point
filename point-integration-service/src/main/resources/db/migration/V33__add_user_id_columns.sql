-- V33: Add immutable Keycloak user UUID (sub claim) columns to all user-owned tables.
-- Columns are nullable at this stage so the migration is non-destructive.
-- Backfill is handled by UserIdBackfillRunner at startup.
-- NOT NULL enforcement and old-index removal follow in V34.

-- user_alerts
ALTER TABLE user_alerts ADD COLUMN IF NOT EXISTS user_id VARCHAR(36);
CREATE INDEX IF NOT EXISTS idx_user_alert_user_id ON user_alerts(user_id);

-- user_messages (recipient + sender)
ALTER TABLE user_messages ADD COLUMN IF NOT EXISTS recipient_user_id VARCHAR(36);
ALTER TABLE user_messages ADD COLUMN IF NOT EXISTS sender_user_id   VARCHAR(36);
CREATE INDEX IF NOT EXISTS idx_user_message_recipient_id ON user_messages(recipient_user_id);

-- alert_notifications
ALTER TABLE alert_notifications ADD COLUMN IF NOT EXISTS user_id VARCHAR(36);
CREATE INDEX IF NOT EXISTS idx_alert_notification_user_id ON alert_notifications(user_id);

-- user_profiles
ALTER TABLE user_profiles ADD COLUMN IF NOT EXISTS user_id VARCHAR(36);
CREATE UNIQUE INDEX IF NOT EXISTS idx_user_profile_user_id ON user_profiles(user_id);

-- user_search_history
ALTER TABLE user_search_history ADD COLUMN IF NOT EXISTS user_id VARCHAR(36);
CREATE INDEX IF NOT EXISTS idx_user_search_history_user_id ON user_search_history(user_id);

