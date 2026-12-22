DROP INDEX IF EXISTS "feedback_submissions_submitted_at_idx";
ALTER TABLE "feedback_submissions" DROP COLUMN "submitted_at";
