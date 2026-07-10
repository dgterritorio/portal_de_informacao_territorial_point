-- Create user_messages table for storing messages sent to users
CREATE TABLE IF NOT EXISTS user_messages (
    id BIGSERIAL PRIMARY KEY,
    recipient_username VARCHAR(100) NOT NULL,
    sender_username VARCHAR(100),
    message_type VARCHAR(20) NOT NULL DEFAULT 'SYSTEM',
    subject VARCHAR(255) NOT NULL,
    content TEXT NOT NULL,
    priority VARCHAR(20) NOT NULL DEFAULT 'NORMAL',
    is_read BOOLEAN NOT NULL DEFAULT FALSE,
    read_at TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    link_url VARCHAR(500),
    metadata TEXT
);

-- Create indexes for efficient queries
CREATE INDEX idx_user_message_recipient ON user_messages(recipient_username);
CREATE INDEX idx_user_message_read_status ON user_messages(recipient_username, is_read);
CREATE INDEX idx_user_message_created ON user_messages(created_at DESC);

-- Add comments to table
COMMENT ON TABLE user_messages IS 'Stores messages sent to users (system and admin messages)';
COMMENT ON COLUMN user_messages.recipient_username IS 'Keycloak username of the message recipient';
COMMENT ON COLUMN user_messages.sender_username IS 'Keycloak username of sender (null for system messages)';
COMMENT ON COLUMN user_messages.message_type IS 'Type of message: SYSTEM or ADMIN';
COMMENT ON COLUMN user_messages.subject IS 'Message subject/title';
COMMENT ON COLUMN user_messages.content IS 'Message content/body';
COMMENT ON COLUMN user_messages.priority IS 'Priority level: LOW, NORMAL, HIGH, URGENT';
COMMENT ON COLUMN user_messages.is_read IS 'Whether the message has been read';
COMMENT ON COLUMN user_messages.read_at IS 'Timestamp when the message was read';
COMMENT ON COLUMN user_messages.created_at IS 'Timestamp when the message was created';
COMMENT ON COLUMN user_messages.link_url IS 'Optional link/URL associated with the message';
COMMENT ON COLUMN user_messages.metadata IS 'Optional metadata in JSON format';

