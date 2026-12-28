import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { ApiError } from '../http.js';
import { question } from '../services/learning-services.js';

export const studyId = z.string().min(1).max(128);
export const practiceFields = z.object({
  body: z.string().trim().min(1).max(10_000),
  audioId: studyId.optional(),
  transcript: z.array(z.object({ second: z.number().finite().nonnegative(), text: z.string().trim().min(1).max(500) })).max(80).default([]),
  questions: z.array(question).max(20).default([]),
});

type StudyDb = Prisma.TransactionClient;
type Practice = z.infer<typeof practiceFields>;
export type Question = z.infer<typeof question>;

export function readPractice(value: Prisma.JsonValue | null): Practice {
  const parsed = practiceFields.safeParse(value);
  if (!parsed.success) throw new ApiError(404, 'Bài này chưa có nội dung luyện tập.');
  return parsed.data;
}

export function visibleLessons(userId: string): Prisma.ContentItemWhereInput {
  return {
    course: { language: 'en' },
    practice: { not: Prisma.DbNull },
    OR: [
      { ownerId: userId },
      { status: 'PUBLISHED', isPublic: true },
      { status: 'PUBLISHED', ownerId: null },
    ],
  };
}

function lessonKey(lessonId: string) {
  return /^\d{1,9}$/.test(lessonId) ? { publicId: Number(lessonId) } : { id: lessonId };
}

export async function findLesson(db: StudyDb, lessonId: string, userId: string) {
  const lesson = await db.contentItem.findFirst({ where: { ...lessonKey(lessonId), ...visibleLessons(userId) } });
  if (!lesson) throw new ApiError(404, 'Không tìm thấy bài luyện tập.');
  return lesson;
}

export async function findOwnedLesson(db: StudyDb, lessonId: string, userId: string) {
  const lesson = await db.contentItem.findFirst({ where: { ...lessonKey(lessonId), ownerId: userId } });
  if (!lesson) throw new ApiError(404, 'Không tìm thấy bài của bạn.');
  return lesson;
}

export function publicQuestions(questions: Question[]) {
  return questions.map(({ prompt, options }) => ({ prompt, options }));
}
