-- Create user_profiles table for storing user preferences
CREATE TABLE IF NOT EXISTS user_profiles (
    id BIGSERIAL PRIMARY KEY,
    username VARCHAR(100) UNIQUE NOT NULL,
    preferred_language VARCHAR(10) DEFAULT 'pt',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Create unique index on username
CREATE UNIQUE INDEX idx_user_profile_username ON user_profiles(username);

-- Add comments to table
COMMENT ON TABLE user_profiles IS 'Stores user preferences and settings for authenticated frontend users';
COMMENT ON COLUMN user_profiles.username IS 'Keycloak username of the authenticated user';
COMMENT ON COLUMN user_profiles.preferred_language IS 'User preferred language (locale code: pt, en, etc.)';
COMMENT ON COLUMN user_profiles.created_at IS 'Timestamp when the profile was created';
COMMENT ON COLUMN user_profiles.updated_at IS 'Timestamp when the profile was last updated';

