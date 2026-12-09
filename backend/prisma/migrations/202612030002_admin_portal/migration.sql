ALTER TABLE "WritingAiDraft" RENAME TO "AdminAiReview";
ALTER TABLE "AdminAiReview" RENAME CONSTRAINT "WritingAiDraft_pkey" TO "AdminAiReview_pkey";
ALTER TABLE "AdminAiReview" RENAME CONSTRAINT "WritingAiDraft_attemptId_fkey" TO "AdminAiReview_attemptId_fkey";
ALTER TABLE "AdminAiReview" ALTER COLUMN "feedback" DROP NOT NULL;
ALTER TABLE "AdminAiReview" ADD COLUMN "transcript" JSONB;
