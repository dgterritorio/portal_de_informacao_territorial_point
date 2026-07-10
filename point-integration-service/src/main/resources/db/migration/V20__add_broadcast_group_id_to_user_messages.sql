-- Group all recipient rows that belong to the same broadcast together.
-- When a broadcast is sent, a UUID is generated and stamped on every recipient row.
-- The sent-history endpoint groups by this ID so the backoffice sees one entry per
-- broadcast with a recipient count, instead of N individual rows.
ALTER TABLE user_messages
    ADD COLUMN IF NOT EXISTS broadcast_group_id VARCHAR(36);

COMMENT ON COLUMN user_messages.broadcast_group_id IS
    'UUID shared by all recipient rows created from the same broadcast. '
    'NULL for individual (person-to-person) messages.';

CREATE INDEX IF NOT EXISTS idx_user_message_broadcast_group
    ON user_messages (broadcast_group_id)
    WHERE broadcast_group_id IS NOT NULL;

