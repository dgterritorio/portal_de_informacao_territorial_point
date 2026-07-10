-- V35: Remove NOT NULL constraints from the legacy username columns.
--
-- Context: V33 added the new user_id columns (nullable) and V34 enforced NOT NULL
-- on them. However the original username columns (added in V4/V5/V6/V16) still carry
-- their original NOT NULL constraint. The entities no longer populate these columns,
-- so every INSERT now violates the constraint.
--
-- This migration makes all legacy username columns nullable so that new rows can be
-- written without them. The columns themselves are kept for the backfill data; they
-- will be dropped entirely in a future migration (Phase 5).

-- ── user_alerts (V16) ────────────────────────────────────────────────────────
ALTER TABLE user_alerts ALTER COLUMN username DROP NOT NULL;

-- ── user_messages (V6) ───────────────────────────────────────────────────────
ALTER TABLE user_messages ALTER COLUMN recipient_username DROP NOT NULL;
-- sender_username was already nullable in V6, no change needed.

-- ── alert_notifications (V16) ────────────────────────────────────────────────
ALTER TABLE alert_notifications ALTER COLUMN username DROP NOT NULL;

-- ── user_profiles (V5) ───────────────────────────────────────────────────────
-- username has a UNIQUE constraint; PostgreSQL allows multiple NULLs under UNIQUE.
ALTER TABLE user_profiles ALTER COLUMN username DROP NOT NULL;

-- ── user_search_history (V4) ─────────────────────────────────────────────────
ALTER TABLE user_search_history ALTER COLUMN username DROP NOT NULL;

