-- Add soft-delete support for message recipients.
-- When a recipient deletes a message it is hidden from their inbox but the record is
-- preserved so the backoffice sender can still see it in their sent history.
ALTER TABLE user_messages
    ADD COLUMN IF NOT EXISTS recipient_deleted_at TIMESTAMP;

COMMENT ON COLUMN user_messages.recipient_deleted_at IS
    'Timestamp when the recipient soft-deleted this message. NULL means visible to recipient. '
    'The record is kept so the sender can still see the message in their sent history.';

-- Index so recipient inbox queries (WHERE recipient_deleted_at IS NULL) are efficient.
CREATE INDEX IF NOT EXISTS idx_user_message_recipient_not_deleted
    ON user_messages (recipient_username, recipient_deleted_at)
    WHERE recipient_deleted_at IS NULL;

