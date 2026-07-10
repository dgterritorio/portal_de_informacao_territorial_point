-- V17: Create feedback and improvement tracking system
-- This migration creates tables for user feedback and planned improvements

-- User Feedback table
-- Stores feedback submitted by users (both authenticated and anonymous)
CREATE TABLE user_feedback (
    id BIGSERIAL PRIMARY KEY,
    username VARCHAR(255),  -- Keycloak username (null for anonymous feedback)
    email VARCHAR(255),     -- Contact email (optional)
    feedback_type VARCHAR(50) NOT NULL,  -- BUG, FEATURE_REQUEST, IMPROVEMENT, COMPLAINT, PRAISE, OTHER
    category VARCHAR(100),  -- USABILITY, PERFORMANCE, CONTENT, ACCESSIBILITY, OTHER
    subject VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    page_url VARCHAR(500),  -- URL where feedback was submitted
    user_agent TEXT,        -- Browser/device information
    status VARCHAR(50) NOT NULL DEFAULT 'NEW',  -- NEW, UNDER_REVIEW, PLANNED, IN_PROGRESS, COMPLETED, REJECTED
    priority VARCHAR(20) DEFAULT 'NORMAL',  -- LOW, NORMAL, HIGH, URGENT
    assigned_to VARCHAR(255),  -- Admin username assigned to handle this feedback
    admin_notes TEXT,       -- Internal notes from admins
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    resolved_at TIMESTAMP
);

-- Indexes for user_feedback
CREATE INDEX idx_user_feedback_username ON user_feedback(username);
CREATE INDEX idx_user_feedback_type ON user_feedback(feedback_type);
CREATE INDEX idx_user_feedback_status ON user_feedback(status);
CREATE INDEX idx_user_feedback_created_at ON user_feedback(created_at DESC);
CREATE INDEX idx_user_feedback_assigned_to ON user_feedback(assigned_to);

-- Planned Improvements table
-- Tracks improvements planned based on feedback
CREATE TABLE planned_improvements (
    id BIGSERIAL PRIMARY KEY,
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    improvement_type VARCHAR(50) NOT NULL,  -- FEATURE, ENHANCEMENT, BUG_FIX, PERFORMANCE, ACCESSIBILITY
    priority VARCHAR(20) NOT NULL DEFAULT 'NORMAL',  -- LOW, NORMAL, HIGH, URGENT
    status VARCHAR(50) NOT NULL DEFAULT 'PLANNED',  -- PLANNED, IN_PROGRESS, TESTING, COMPLETED, CANCELLED
    target_version VARCHAR(50),  -- e.g., "1.2.0", "Q2 2026"
    estimated_effort VARCHAR(50),  -- e.g., "1 day", "1 week", "1 month"
    assigned_to VARCHAR(255),  -- Admin username
    created_by VARCHAR(255) NOT NULL,  -- Admin who created the improvement
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    started_at TIMESTAMP,
    completed_at TIMESTAMP,
    notes TEXT
);

-- Indexes for planned_improvements
CREATE INDEX idx_planned_improvements_status ON planned_improvements(status);
CREATE INDEX idx_planned_improvements_priority ON planned_improvements(priority);
CREATE INDEX idx_planned_improvements_created_at ON planned_improvements(created_at DESC);
CREATE INDEX idx_planned_improvements_assigned_to ON planned_improvements(assigned_to);

-- Feedback-Improvement relationship table
-- Links feedback items to planned improvements (many-to-many)
CREATE TABLE feedback_improvement_link (
    feedback_id BIGINT NOT NULL REFERENCES user_feedback(id) ON DELETE CASCADE,
    improvement_id BIGINT NOT NULL REFERENCES planned_improvements(id) ON DELETE CASCADE,
    linked_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    linked_by VARCHAR(255) NOT NULL,  -- Admin who created the link
    PRIMARY KEY (feedback_id, improvement_id)
);

-- Indexes for feedback_improvement_link
CREATE INDEX idx_feedback_improvement_link_feedback ON feedback_improvement_link(feedback_id);
CREATE INDEX idx_feedback_improvement_link_improvement ON feedback_improvement_link(improvement_id);

-- User Statistics view
-- Aggregates user activity statistics
CREATE OR REPLACE VIEW user_statistics AS
SELECT 
    u.username,
    COUNT(DISTINCT ush.id) as total_searches,
    COUNT(DISTINCT um.id) as total_messages,
    COUNT(DISTINCT ua.id) as total_alerts,
    COUNT(DISTINCT uf.id) as total_feedback,
    MAX(ush.timestamp) as last_search_at,
    MAX(um.created_at) as last_message_at,
    MIN(ush.timestamp) as first_activity_at
FROM (
    SELECT DISTINCT username FROM user_search_history
    UNION
    SELECT DISTINCT recipient_username as username FROM user_messages
    UNION
    SELECT DISTINCT username FROM user_alerts
    UNION
    SELECT DISTINCT username FROM user_feedback WHERE username IS NOT NULL
) u
LEFT JOIN user_search_history ush ON u.username = ush.username
LEFT JOIN user_messages um ON u.username = um.recipient_username
LEFT JOIN user_alerts ua ON u.username = ua.username
LEFT JOIN user_feedback uf ON u.username = uf.username
GROUP BY u.username;

-- Comments
COMMENT ON TABLE user_feedback IS 'Stores user feedback including bugs, feature requests, and general comments';
COMMENT ON TABLE planned_improvements IS 'Tracks planned improvements and features based on feedback';
COMMENT ON TABLE feedback_improvement_link IS 'Links feedback items to planned improvements';
COMMENT ON VIEW user_statistics IS 'Aggregated user activity statistics';

