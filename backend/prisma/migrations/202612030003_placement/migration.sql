ALTER TABLE "WritingReview" ADD COLUMN "placementBand" TEXT CHECK ("placementBand" IN ('A1', 'A2', 'B1', 'B2'));

CREATE TABLE "PlacementResult" (
  "userId" TEXT PRIMARY KEY REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "version" TEXT NOT NULL,
  "answers" JSONB NOT NULL,
  "reading" TEXT NOT NULL,
  "listening" TEXT NOT NULL,
  "level" TEXT NOT NULL,
  "active" BOOLEAN NOT NULL DEFAULT true,
  "writingAttemptId" TEXT NOT NULL REFERENCES "StudyAttempt"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "speakingAttemptId" TEXT REFERENCES "StudyAttempt"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE UNIQUE INDEX "PlacementResult_writingAttemptId_key" ON "PlacementResult"("writingAttemptId");
CREATE UNIQUE INDEX "PlacementResult_speakingAttemptId_key" ON "PlacementResult"("speakingAttemptId");

