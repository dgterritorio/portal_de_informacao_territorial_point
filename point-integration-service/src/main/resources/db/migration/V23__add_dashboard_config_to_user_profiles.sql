-- Add dashboard_config column to store observatorio dashboard state (JSON text)
ALTER TABLE user_profiles ADD COLUMN dashboard_config TEXT;

COMMENT ON COLUMN user_profiles.dashboard_config IS 'JSON string storing the user observatorio dashboard configuration (selected indicators, active tab, etc.)';

