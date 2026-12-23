import { lockLearner } from './learner-level.js';
import { Prisma, type PrismaClient } from '@prisma/client';
import { Router, type RequestHandler } from 'express';
import { z } from 'zod';
import { ApiError, ok } from '../http.js';
import { recordStudy } from '../study/study.js';
import { placementPrompts, placementQuestions, placementVersion, scorePlacement, startingBand } from './placement-bank.js';

const review = { select: { id: true, teacherReview: { select: { publishedAt: true, placementBand: true } } } } as const;
const evidence = { writingAttempt: review, speakingAttempt: review } as const;
type Result = Prisma.PlacementResultGetPayload<{ include: typeof evidence }>;
type Tx = Prisma.TransactionClient;

function skillResult(attempt: Result['speakingAttempt']) {
  const band = attempt?.teacherReview?.publishedAt ? attempt.teacherReview.placementBand : null;
  return { status: !attempt ? 'missing' : band ? 'reviewed' : 'pending', level: band, attemptId: attempt?.id ?? null };
}

function view(result: Result) {
  const answers = z.record(z.string(), z.int()).parse(result.answers);
  const scores = result.version === placementVersion ? scorePlacement(answers) : null;
  return {
    level: result.level, reading: result.reading, listening: result.listening,
    readingBelowA1: scores?.readingBelowA1 ?? false, listeningBelowA1: scores?.listeningBelowA1 ?? false,
    writing: skillResult(result.writingAttempt), speaking: skillResult(result.speakingAttempt),
  };
}

export async function refreshPlacementAfterReview(tx: Tx, userId: string) {
  const result = await tx.placementResult.findUniqueOrThrow({ where: { userId }, include: evidence });
  const productiveBands = [result.writingAttempt, result.speakingAttempt]
    .map(attempt => skillResult(attempt).level).filter((band): band is string => band !== null);
  const level = startingBand([result.reading, result.listening, ...productiveBands]);
  if (level === result.level) return;
  if (result.active) {
    await tx.user.updateMany({ where: { id: userId, level: result.level }, data: { level } });
  }
  await tx.placementResult.update({ where: { userId }, data: { level } });
}

const placementLesson = { WRITING: 'entry-v1-writing', SPEAKING: 'entry-v1-speaking' } as const;
type ProductiveSkill = keyof typeof placementLesson;
export function isPlacementLesson(id: string, mode: ProductiveSkill) {
  return id === placementLesson[mode];
}

async function sample(tx: Tx, userId: string, mode: ProductiveSkill, answer: string) {
  const assignment = placementPrompts[mode];
  const lessonId = placementLesson[mode];
  // Keep diagnostic prompts out of regular course and milestone lists. Each submission snapshots its assignment.
  await tx.contentItem.upsert({
    where: { id: lessonId }, update: {},
    create: {
      id: lessonId, courseId: 'english-first-steps', status: 'DRAFT', contentType: mode,
      title: mode === 'WRITING' ? 'Đầu vào · Writing' : 'Đầu vào · Speaking',
      preview: assignment, practice: { body: assignment }, order: 0, minutes: 5,
    },
  });
  const response = mode === 'WRITING' ? { assignment, text: answer } : { assignment, audioId: answer };
  return tx.studyAttempt.create({
    data: { userId, lessonId, mode, response, state: 'SUBMITTED', submittedAt: new Date() }, select: { id: true },
  });
}

const audioId = z.string().min(1).max(128);
async function requireRecording(tx: Tx, userId: string, id: string) {
  if (!await tx.studyMedia.count({ where: { id, ownerId: userId } })) {
    throw new ApiError(400, 'Không tìm thấy bản ghi âm của bạn. Hãy tải lại bản ghi.');
  }
}

export function placementRoutes(db: PrismaClient, auth: RequestHandler) {
  const router = Router();
  router.use(auth);
  router.get('/', async (_req, res) => {
    const result = await db.placementResult.findUnique({ where: { userId: res.locals.user.id }, include: evidence });
    ok(res, {
      version: placementVersion, questions: placementQuestions,
      writingPrompt: placementPrompts.WRITING, speakingPrompt: placementPrompts.SPEAKING,
      result: result ? view(result) : null,
    });
  });

  router.post('/submit', async (req, res) => {
    const userId = res.locals.user.id as string;
    const input = z.object({
      version: z.string().max(100), answers: z.record(z.string(), z.int()),
      writingText: z.string().trim().min(10).max(5000), audioId: audioId.optional(),
    }).parse(req.body);
    const result = await db.$transaction(async tx => {
      await lockLearner(tx, userId);
      const previous = await tx.placementResult.findUnique({ where: { userId }, include: evidence });
      if (previous) return previous;
      if (input.version !== placementVersion) throw new ApiError(409, 'Đề đã cập nhật. Hãy tải lại bài đầu vào.');
      const scores = scorePlacement(input.answers);
      if (!scores) throw new ApiError(400, 'Hãy trả lời tất cả câu hỏi trong đề hiện tại.');
      if (input.audioId) await requireRecording(tx, userId, input.audioId);
      const writing = await sample(tx, userId, 'WRITING', input.writingText);
      const speaking = input.audioId ? await sample(tx, userId, 'SPEAKING', input.audioId) : null;
      const level = startingBand([scores.reading, scores.listening]);
      await tx.user.update({ where: { id: userId }, data: { level } });
      await recordStudy(tx, userId);
      return tx.placementResult.create({
        data: {
          userId, version: input.version, answers: input.answers, reading: scores.reading, listening: scores.listening, level,
          writingAttemptId: writing.id, speakingAttemptId: speaking?.id,
        }, include: evidence,
      });
    });
    ok(res, view(result));
  });

  router.post('/speaking', async (req, res) => {
    const userId = res.locals.user.id as string;
    const input = z.object({ audioId }).parse(req.body);
    const result = await db.$transaction(async tx => {
      await lockLearner(tx, userId);
      const previous = await tx.placementResult.findUnique({ where: { userId }, include: evidence });
      if (!previous) throw new ApiError(409, 'Hoàn tất phần đọc, nghe và viết trước khi bổ sung bài nói.');
      if (previous.speakingAttempt) return previous;
      await requireRecording(tx, userId, input.audioId);
      const speaking = await sample(tx, userId, 'SPEAKING', input.audioId);
      await recordStudy(tx, userId);
      return tx.placementResult.update({ where: { userId }, data: { speakingAttemptId: speaking.id }, include: evidence });
    });
    ok(res, view(result));
  });
  return router;
}
