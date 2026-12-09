import { Prisma, type PrismaClient } from '@prisma/client';

export async function saveAdminAnalysis(
  db: PrismaClient,
  attemptId: string,
  field: 'feedback' | 'transcript',
  value: Prisma.InputJsonValue,
) {
  return db.$transaction(async (tx) => {
    await tx.adminAiReview.createMany({ data: { attemptId, [field]: value }, skipDuplicates: true });
    await tx.adminAiReview.updateMany({
      where: { attemptId, [field]: { equals: Prisma.DbNull } },
      data: { [field]: value },
    });
    return (await tx.adminAiReview.findUniqueOrThrow({ where: { attemptId } }))[field];
  });
}
