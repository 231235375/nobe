-- The unique index already covers lookups by (userId, dateKey).
-- Remove the redundant duplicate index without changing table data.
DROP INDEX IF EXISTS "daily_checkin_userId_dateKey_idx";
