import type { Prisma } from '@prisma/client';

export const cefrLevels = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as const;

// A review, a retry, profile edit and lesson advancement may update the same student's current band.
export async function lockLearner(tx: Prisma.TransactionClient, userId: string) {
  await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${userId} FOR UPDATE`;
}

export async function detachPlacement(tx: Prisma.TransactionClient, userId: string, changedTo?: string) {
  await tx.placementResult.updateMany({ where: { userId, active: true, ...(changedTo && { user: { level: { not: changedTo } } }) }, data: { active: false } });
}
