-- Retroactively assign broadcast_group_id to existing broadcast-like messages.
--
-- Messages sent to multiple recipients with the same sender_username, subject,
-- content, and priority within the same minute are treated as a single broadcast.
-- Each such group receives a new shared UUID so the backoffice history view can
-- collapse them into a single entry with the correct recipient count.
--
-- Rows where broadcast_group_id is already set are left untouched.
-- Individual messages (only one recipient for a given sender+subject+content+priority+minute)
-- are also left untouched (no broadcast_group_id assigned).

WITH groups AS (
    -- Find combinations that were sent to more than one recipient (i.e. broadcasts)
    SELECT
        sender_username,
        subject,
        content,
        priority,
        date_trunc('minute', created_at) AS created_minute
    FROM user_messages
    WHERE broadcast_group_id IS NULL
      AND sender_username IS NOT NULL
    GROUP BY sender_username, subject, content, priority, date_trunc('minute', created_at)
    HAVING COUNT(*) > 1
),
uuid_map AS (
    -- Generate exactly one UUID per group
    SELECT
        sender_username,
        subject,
        content,
        priority,
        created_minute,
        gen_random_uuid()::TEXT AS group_uuid
    FROM groups
)
UPDATE user_messages m
SET broadcast_group_id = u.group_uuid
FROM uuid_map u
WHERE m.sender_username   = u.sender_username
  AND m.subject           = u.subject
  AND m.content           = u.content
  AND m.priority          = u.priority
  AND date_trunc('minute', m.created_at) = u.created_minute
  AND m.broadcast_group_id IS NULL;

