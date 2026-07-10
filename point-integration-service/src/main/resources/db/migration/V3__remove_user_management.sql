-- PoInT Backoffice Migration V3
-- Description: Remove user management tables and references
-- Reason: User management is now handled by Keycloak

-- Drop foreign key constraint from audit_logs
ALTER TABLE audit_logs DROP CONSTRAINT IF EXISTS audit_logs_user_id_fkey;

-- Drop user_id column from audit_logs and add username column
ALTER TABLE audit_logs DROP COLUMN IF EXISTS user_id;
ALTER TABLE audit_logs ADD COLUMN IF NOT EXISTS username VARCHAR(100);

-- Drop users table (all user management is now in Keycloak)
DROP TABLE IF EXISTS users CASCADE;

-- Drop indexes related to users table
DROP INDEX IF EXISTS idx_users_username;
DROP INDEX IF EXISTS idx_users_email;
DROP INDEX IF EXISTS idx_users_role;
DROP INDEX IF EXISTS idx_users_enabled;

-- Update audit_logs index to use username instead of user_id
DROP INDEX IF EXISTS idx_audit_logs_user_id;
CREATE INDEX IF NOT EXISTS idx_audit_logs_username ON audit_logs(username);

-- Add comment to audit_logs table
COMMENT ON TABLE audit_logs IS 'Audit log for tracking administrative actions. User management is handled by Keycloak.';
COMMENT ON COLUMN audit_logs.username IS 'Keycloak username of the user who performed the action';

