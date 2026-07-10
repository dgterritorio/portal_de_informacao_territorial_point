-- Create user_search_history table for tracking authenticated user searches
CREATE TABLE IF NOT EXISTS user_search_history (
    id BIGSERIAL PRIMARY KEY,
    username VARCHAR(100) NOT NULL,
    query TEXT NOT NULL,
    result_count INTEGER,
    timestamp TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for efficient querying
CREATE INDEX idx_username ON user_search_history(username);
CREATE INDEX idx_username_timestamp ON user_search_history(username, timestamp DESC);

-- Add comment to table
COMMENT ON TABLE user_search_history IS 'Stores search history for authenticated users to display in their profile';
COMMENT ON COLUMN user_search_history.username IS 'Keycloak username of the authenticated user';
COMMENT ON COLUMN user_search_history.query IS 'Search query text';
COMMENT ON COLUMN user_search_history.result_count IS 'Number of results returned for this search';
COMMENT ON COLUMN user_search_history.timestamp IS 'Timestamp when the search was performed';

