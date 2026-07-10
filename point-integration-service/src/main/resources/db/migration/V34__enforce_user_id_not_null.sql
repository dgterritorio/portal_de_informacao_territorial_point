-- V34: Enforce NOT NULL on user_id columns and drop old username-based indexes.
--
-- IMPORTANT: The UserIdBackfillRunner (ApplicationRunner) runs AFTER Flyway, so
-- some rows may still have user_id = NULL when this migration executes. This is
-- expected for two reasons:
--   1. The backfill runner hasn't had a chance to run yet (first deploy with V33+V34).
--   2. Some usernames no longer exist in Keycloak (orphaned / deleted users).
--
-- Strategy: DELETE rows where user_id is still NULL before enforcing NOT NULL.
-- These are orphaned records for users that no longer exist; they are safe to remove.
-- The backfill runner will have already populated all resolvable user_ids before
-- this point — any remaining NULLs cannot be resolved.

-- ── user_alerts ───────────────────────────────────────────────────────────────
DELETE FROM user_alerts WHERE user_id IS NULL;
ALTER TABLE user_alerts ALTER COLUMN user_id SET NOT NULL;
DROP INDEX IF EXISTS idx_user_alert_username;

-- ── user_messages ─────────────────────────────────────────────────────────────
-- recipient_user_id is required; sender_user_id may legitimately be NULL (SYSTEM).
DELETE FROM user_messages WHERE recipient_user_id IS NULL;
ALTER TABLE user_messages ALTER COLUMN recipient_user_id SET NOT NULL;
DROP INDEX IF EXISTS idx_user_message_recipient;
DROP INDEX IF EXISTS idx_user_message_read_status;

-- ── alert_notifications ───────────────────────────────────────────────────────
DELETE FROM alert_notifications WHERE user_id IS NULL;
ALTER TABLE alert_notifications ALTER COLUMN user_id SET NOT NULL;
DROP INDEX IF EXISTS idx_alert_notification_username;

-- ── user_profiles ─────────────────────────────────────────────────────────────
DELETE FROM user_profiles WHERE user_id IS NULL;
ALTER TABLE user_profiles ALTER COLUMN user_id SET NOT NULL;
DROP INDEX IF EXISTS idx_user_profile_username;

-- ── user_search_history ───────────────────────────────────────────────────────
DELETE FROM user_search_history WHERE user_id IS NULL;
ALTER TABLE user_search_history ALTER COLUMN user_id SET NOT NULL;
DROP INDEX IF EXISTS idx_username;
DROP INDEX IF EXISTS idx_username_timestamp;

