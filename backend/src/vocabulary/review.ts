import type { PrismaClient } from '@prisma/client';
import { z } from 'zod';
import { ApiError } from '../http.js';
import { recordStudy } from '../progress/study-day.js';

export const rating = z.enum(['again', 'hard', 'good', 'easy']);
const dayMs = 86_400_000;

export function schedule(previousBox: number, answer: z.infer<typeof rating>, now: Date) {
  const box = answer === 'again' ? 1 : answer === 'hard' ? previousBox : Math.min(10, previousBox + (answer === 'easy' ? 2 : 1));
  const days = ({ again: 0, hard: 1, good: box * 2, easy: box * 4 })[answer];
  return { box, nextReview: new Date(now.valueOf() + days * dayMs), reviewedAt: now };
}

export async function reviewCard(db: PrismaClient, userId: string, cardId: string, answer: z.infer<typeof rating>) {
  const now = new Date();
  return db.$transaction(async tx => {
    const locked = await tx.$queryRaw<{ id: string }[]>`
      SELECT c.id FROM "Card" c JOIN "Deck" d ON c."deckId" = d.id WHERE c.id = ${cardId} AND d."ownerId" = ${userId}
      FOR UPDATE OF c
    `;
    if (!locked.length) throw new ApiError(404, 'Sao chép bộ thẻ về tài khoản trước khi ôn.');
    const where = { userId_cardId: { userId, cardId } };
    const previous = await tx.cardReview.findUnique({ where });
    if (previous && previous.nextReview > now) throw new ApiError(409, 'Thẻ này chưa đến lịch ôn.');
    const data = schedule(previous?.box ?? 1, answer, now);
    const review = await tx.cardReview.upsert({ where, create: { userId, cardId, ...data }, update: data });
    await recordStudy(tx, userId);
    return review;
  });
}
