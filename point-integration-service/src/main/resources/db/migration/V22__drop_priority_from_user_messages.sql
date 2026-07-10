-- Priority is no longer used in the messaging feature.
-- Drop the column and its associated index (if any).
ALTER TABLE user_messages DROP COLUMN IF EXISTS priority;

