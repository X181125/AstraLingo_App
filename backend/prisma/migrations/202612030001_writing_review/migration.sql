CREATE TYPE "UserRole" AS ENUM ('LEARNER', 'ADMIN');
ALTER TABLE "User" ADD COLUMN "role" "UserRole" NOT NULL DEFAULT 'LEARNER';

CREATE TABLE "WritingReview" (
    "attemptId" TEXT NOT NULL,
    "reviewerId" TEXT,
    "score" INTEGER NOT NULL,
    "comment" TEXT NOT NULL,
    "criteria" JSONB NOT NULL,
    "suggestedText" TEXT,
    "revision" INTEGER NOT NULL DEFAULT 1,
    "publishedAt" TIMESTAMP(3),
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "WritingReview_pkey" PRIMARY KEY ("attemptId"),
    CONSTRAINT "WritingReview_score_check" CHECK ("score" BETWEEN 0 AND 100),
    CONSTRAINT "WritingReview_attemptId_fkey" FOREIGN KEY ("attemptId") REFERENCES "StudyAttempt"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "WritingReview_reviewerId_fkey" FOREIGN KEY ("reviewerId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX "StudyAttempt_mode_submittedAt_id_idx" ON "StudyAttempt"("mode", "submittedAt", "id");
CREATE INDEX "WritingReview_reviewerId_idx" ON "WritingReview"("reviewerId");
CREATE INDEX "WritingReview_publishedAt_attemptId_idx" ON "WritingReview"("publishedAt", "attemptId");

CREATE TABLE "WritingAiDraft" (
    "attemptId" TEXT NOT NULL,
    "feedback" JSONB NOT NULL,
    CONSTRAINT "WritingAiDraft_pkey" PRIMARY KEY ("attemptId"),
    CONSTRAINT "WritingAiDraft_attemptId_fkey" FOREIGN KEY ("attemptId") REFERENCES "StudyAttempt"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
