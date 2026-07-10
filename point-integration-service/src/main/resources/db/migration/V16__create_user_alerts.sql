-- Create user_alerts table for managing user notification alerts
CREATE TABLE IF NOT EXISTS user_alerts (
    id BIGSERIAL PRIMARY KEY,
    username VARCHAR(100) NOT NULL,
    alert_type VARCHAR(50) NOT NULL,
    name VARCHAR(200) NOT NULL,
    description TEXT,
    data_service_id VARCHAR(200),
    theme_category VARCHAR(50),
    notification_channels VARCHAR(100) NOT NULL DEFAULT 'EMAIL',
    notification_email VARCHAR(200),
    notification_phone VARCHAR(20),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    notification_frequency VARCHAR(20) NOT NULL DEFAULT 'IMMEDIATE',
    last_triggered_at TIMESTAMP,
    trigger_count INTEGER DEFAULT 0,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_alert_type CHECK (alert_type IN ('DATA_SERVICE_UPDATE', 'THEME_PUBLICATION')),
    CONSTRAINT chk_notification_frequency CHECK (notification_frequency IN ('IMMEDIATE', 'DAILY', 'WEEKLY')),
    CONSTRAINT chk_theme_category CHECK (theme_category IN ('CADASTRO', 'CARTOGRAFIA', 'ORDENAMENTO_TERRITORIO', 'SNIG', 'SMOS', 'FOTOGRAFIA_AEREA', 'GEODESIA', 'SNIT', 'CARTOGRAFIA_ANTIGA', 'DGT', 'APA', 'MERA_COMUNICACAO_PREVIA', 'FORA_AMBITO_DGT', 'OUTROS'))
);

-- Create indexes for efficient querying
CREATE INDEX idx_user_alert_username ON user_alerts(username);
CREATE INDEX idx_user_alert_active ON user_alerts(is_active);
CREATE INDEX idx_user_alert_type ON user_alerts(alert_type);

-- Create alert_notifications table for tracking sent notifications
CREATE TABLE IF NOT EXISTS alert_notifications (
    id BIGSERIAL PRIMARY KEY,
    alert_id BIGINT NOT NULL,
    username VARCHAR(100) NOT NULL,
    channel VARCHAR(20) NOT NULL,
    subject VARCHAR(500) NOT NULL,
    content TEXT NOT NULL,
    recipient_address VARCHAR(200),
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    error_message TEXT,
    provider_message_id VARCHAR(200),
    sent_at TIMESTAMP,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    retry_count INTEGER DEFAULT 0,
    last_retry_at TIMESTAMP,
    CONSTRAINT chk_notification_channel CHECK (channel IN ('EMAIL', 'SPNE', 'SMS', 'IN_APP')),
    CONSTRAINT chk_notification_status CHECK (status IN ('PENDING', 'SENT', 'FAILED', 'RETRYING')),
    CONSTRAINT fk_alert_notification_alert FOREIGN KEY (alert_id) REFERENCES user_alerts(id) ON DELETE CASCADE
);

-- Create indexes for efficient querying
CREATE INDEX idx_alert_notification_alert_id ON alert_notifications(alert_id);
CREATE INDEX idx_alert_notification_username ON alert_notifications(username);
CREATE INDEX idx_alert_notification_status ON alert_notifications(status);
CREATE INDEX idx_alert_notification_sent_at ON alert_notifications(sent_at DESC);

-- Add comments to tables and columns
COMMENT ON TABLE user_alerts IS 'Stores user notification alerts for data service updates and theme publications';
COMMENT ON COLUMN user_alerts.username IS 'Keycloak username of the user who created this alert';
COMMENT ON COLUMN user_alerts.alert_type IS 'Type of alert: DATA_SERVICE_UPDATE or THEME_PUBLICATION';
COMMENT ON COLUMN user_alerts.name IS 'Alert name/title';
COMMENT ON COLUMN user_alerts.description IS 'Alert description';
COMMENT ON COLUMN user_alerts.data_service_id IS 'For DATA_SERVICE_UPDATE: ID or name of the data service to monitor';
COMMENT ON COLUMN user_alerts.theme_category IS 'For THEME_PUBLICATION: Theme/category to monitor';
COMMENT ON COLUMN user_alerts.notification_channels IS 'Notification channels (comma-separated: EMAIL,SPNE,SMS)';
COMMENT ON COLUMN user_alerts.notification_email IS 'Email address for notifications (if different from user profile)';
COMMENT ON COLUMN user_alerts.notification_phone IS 'Phone number for SMS notifications';
COMMENT ON COLUMN user_alerts.is_active IS 'Whether this alert is active';
COMMENT ON COLUMN user_alerts.notification_frequency IS 'Frequency of notifications: IMMEDIATE, DAILY, or WEEKLY';
COMMENT ON COLUMN user_alerts.last_triggered_at IS 'Last time this alert was triggered';
COMMENT ON COLUMN user_alerts.trigger_count IS 'Number of times this alert has been triggered';

COMMENT ON TABLE alert_notifications IS 'Tracks all notifications sent for user alerts';
COMMENT ON COLUMN alert_notifications.alert_id IS 'Reference to the alert that triggered this notification';
COMMENT ON COLUMN alert_notifications.username IS 'Username of the recipient';
COMMENT ON COLUMN alert_notifications.channel IS 'Notification channel used: EMAIL, SPNE, SMS, or IN_APP';
COMMENT ON COLUMN alert_notifications.subject IS 'Notification subject/title';
COMMENT ON COLUMN alert_notifications.content IS 'Notification content/body';
COMMENT ON COLUMN alert_notifications.recipient_address IS 'Recipient address (email, phone, etc.)';
COMMENT ON COLUMN alert_notifications.status IS 'Notification status: PENDING, SENT, FAILED, or RETRYING';
COMMENT ON COLUMN alert_notifications.error_message IS 'Error message if notification failed';
COMMENT ON COLUMN alert_notifications.provider_message_id IS 'External provider message ID (SendGrid, SPNE, etc.)';
COMMENT ON COLUMN alert_notifications.sent_at IS 'Timestamp when notification was sent';
COMMENT ON COLUMN alert_notifications.retry_count IS 'Number of retry attempts';
COMMENT ON COLUMN alert_notifications.last_retry_at IS 'Timestamp of last retry attempt';

-- Insert sample alerts for testing
INSERT INTO user_alerts (username, alert_type, name, description, data_service_id, notification_channels, is_active, notification_frequency)
VALUES
    ('admin', 'DATA_SERVICE_UPDATE', 'Alerta SNIG', 'Notificação de atualizações do SNIG', 'snig-main', 'EMAIL', true, 'IMMEDIATE'),
    ('admin', 'THEME_PUBLICATION', 'Novos Mapas', 'Notificação de novos mapas publicados', NULL, 'EMAIL', true, 'DAILY');

-- Update theme_category for the second sample alert
UPDATE user_alerts SET theme_category = 'CARTOGRAFIA' WHERE name = 'Novos Mapas';

