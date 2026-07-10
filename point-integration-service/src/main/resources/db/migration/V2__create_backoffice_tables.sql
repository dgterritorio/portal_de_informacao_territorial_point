-- PoInT Backoffice Tables Migration
-- Version: 2
-- Description: Creates tables for authentication, analytics, and audit logging

-- Users table for authentication and authorization
CREATE TABLE IF NOT EXISTS users (
    id BIGSERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(100),
    role VARCHAR(20) NOT NULL DEFAULT 'VIEWER',
    enabled BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_login TIMESTAMP,
    CONSTRAINT chk_role CHECK (role IN ('ADMIN', 'EDITOR', 'VIEWER'))
);

-- Search logs table for tracking all search queries
CREATE TABLE IF NOT EXISTS search_logs (
    id BIGSERIAL PRIMARY KEY,
    query TEXT NOT NULL,
    results_count INTEGER,
    response_time_ms INTEGER,
    cache_hit BOOLEAN DEFAULT false,
    ip_address INET,
    user_agent TEXT,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    error_message TEXT
);

-- API metrics table for performance monitoring
CREATE TABLE IF NOT EXISTS api_metrics (
    id BIGSERIAL PRIMARY KEY,
    endpoint VARCHAR(255) NOT NULL,
    method VARCHAR(10) NOT NULL,
    status_code INTEGER,
    response_time_ms INTEGER,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    error_message TEXT
);

-- Audit logs table for tracking admin actions
CREATE TABLE IF NOT EXISTS audit_logs (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT REFERENCES users(id) ON DELETE SET NULL,
    action VARCHAR(100) NOT NULL,
    resource VARCHAR(255),
    details JSONB,
    ip_address INET,
    timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for performance optimization
CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_users_enabled ON users(enabled);

CREATE INDEX IF NOT EXISTS idx_search_logs_timestamp ON search_logs(timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_search_logs_query ON search_logs(query);
CREATE INDEX IF NOT EXISTS idx_search_logs_cache_hit ON search_logs(cache_hit);

CREATE INDEX IF NOT EXISTS idx_api_metrics_timestamp ON api_metrics(timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_api_metrics_endpoint ON api_metrics(endpoint);
CREATE INDEX IF NOT EXISTS idx_api_metrics_method ON api_metrics(method);

CREATE INDEX IF NOT EXISTS idx_audit_logs_timestamp ON audit_logs(timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_action ON audit_logs(action);

-- Insert default admin user
-- Username: admin
-- Password: Admin123! (BCrypt hash - generated with strength 10)
-- Note: This is a BCrypt hash of "Admin123!" - change password after first login!
INSERT INTO users (username, email, password_hash, full_name, role, enabled)
VALUES (
    'admin',
    'admin@dgterritorio.gov.pt',
    '$2a$10$aRYqWUhoMjU2d15e8hIV3.WDyzixMlx1/VX8tTprh9tQ8xk7he7Fm',
    'Administrator',
    'ADMIN',
    true
)
ON CONFLICT (username) DO NOTHING;

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create trigger for users table
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Comments for documentation
COMMENT ON TABLE users IS 'Admin users for backoffice authentication';
COMMENT ON TABLE search_logs IS 'Logs of all search queries made through the public portal';
COMMENT ON TABLE api_metrics IS 'Performance metrics for all API endpoints';
COMMENT ON TABLE audit_logs IS 'Audit trail of all administrative actions';

COMMENT ON COLUMN users.role IS 'User role: ADMIN (full access), EDITOR (read/write analytics), VIEWER (read-only)';
COMMENT ON COLUMN search_logs.cache_hit IS 'Whether the search result was served from Redis cache';
COMMENT ON COLUMN api_metrics.response_time_ms IS 'API response time in milliseconds';
COMMENT ON COLUMN audit_logs.details IS 'JSON object with additional action details';

