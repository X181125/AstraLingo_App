import type { ExamAttempt, PrismaClient } from '@prisma/client';
import { recordStudy } from '../progress/study-day.js';
import { scoreSnapshot, type Exam } from './source.js';

export function attemptLifecycle(prisma: PrismaClient) {
  async function finish(attempt: ExamAttempt): Promise<ExamAttempt> {
    const exam = attempt.snapshot as unknown as Exam;
    const correct = scoreSnapshot(exam, attempt.answers);
    const updated = await prisma.$transaction(async tx => {
      const change = await tx.examAttempt.updateMany({
        where: { id: attempt.id, revision: attempt.revision, submittedAt: null },
        data: { submittedAt: new Date(), openKey: null, correct, revision: { increment: 1 } },
      });
      if (change.count) await recordStudy(tx, attempt.userId);
      return change;
    });
    const latest = await prisma.examAttempt.findUniqueOrThrow({ where: { id: attempt.id } });
    if (!updated.count && !latest.submittedAt) return finish(latest);
    return latest;
  }

  async function current(attempt: ExamAttempt) {
    return !attempt.submittedAt && attempt.expiresAt.getTime() <= Date.now() ? finish(attempt) : attempt;
  }

  return { finish, current };
}
