import type { Prisma } from '@prisma/client';

export function studyDate(date = new Date()) {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh', year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
}

export async function recordStudy(db: Prisma.TransactionClient, userId: string) {
  const day = studyDate();
  await db.studyDay.createMany({ data: [{ userId, day }], skipDuplicates: true });
}
