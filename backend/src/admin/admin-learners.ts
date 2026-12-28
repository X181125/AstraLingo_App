import { Prisma, type PrismaClient } from '@prisma/client';
import { Router, type RequestHandler } from 'express';
import { z } from 'zod';
import { requireAdmin } from './admin-access.js';
import { saveAdminAnalysis } from './admin-ai.js';
import { trackAi } from '../services/ai-audit.js';
import type { Config } from '../config.js';
import { ApiError, ok } from '../http.js';
import { aiCapabilities, generate } from '../services/learning-services.js';
import { readAudio } from '../study/audio.js';
import { generateProductiveFeedback, teacherReviewResult } from '../study/feedback.js';
import { isPlacementLesson } from '../progress/placement.js';

const id = z.string().min(1).max(128);
const page = z.coerce.number().int().min(1).max(10000).default(1);
const skills = ['WRITING', 'SPEAKING'] as const;
const limit = 20;
const submitted = {
  mode: { in: [...skills] },
  state: { in: ['SUBMITTED', 'COMPLETED'] },
  submittedAt: { not: null },
} satisfies Prisma.StudyAttemptWhereInput;
const learner = { id: true, name: true, email: true, level: true, createdAt: true } as const;
const publishedLesson = { status: 'PUBLISHED', ownerId: null } satisfies Prisma.ContentItemWhereInput;

export function adminLearners(db: PrismaClient, auth: RequestHandler) {
  const router = Router();
  router.use(auth, requireAdmin);

  router.get('/', async (req, res) => {
    const q = z.object({ page, q: z.string().trim().max(120).default(''), skill: z.enum(skills).optional() }).parse(req.query);
    const where: Prisma.UserWhereInput = {
      role: 'LEARNER',
      AND: [
        ...(q.q ? [{ OR: [
          { name: { contains: q.q, mode: 'insensitive' as const } },
          { email: { contains: q.q, mode: 'insensitive' as const } },
        ] }] : []),
        ...(q.skill ? [{ OR: [
          { attempts: { some: { ...submitted, mode: q.skill } } },
          { enrollments: { some: { course: { lessons: { some: { ...publishedLesson, contentType: q.skill } } } } } },
        ] }] : []),
      ],
    };
    const [rows, total] = await Promise.all([
      db.user.findMany({ where, select: learner, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], skip: (q.page - 1) * limit, take: limit }),
      db.user.count({ where }),
    ]);
    const counts = await db.studyAttempt.groupBy({
      by: ['userId', 'mode'],
      where: { ...submitted, userId: { in: rows.map((user) => user.id) } },
      _count: { _all: true },
    });
    const byUser = new Map<string, number>(counts.map((row) => [row.userId + ':' + row.mode, row._count._all]));
    ok(res, {
      items: rows.map((user) => ({
        ...user,
        writingCount: byUser.get(user.id + ':WRITING') ?? 0,
        speakingCount: byUser.get(user.id + ':SPEAKING') ?? 0,
      })),
      total,
      hasMore: q.page * limit < total,
    });
  });

  router.get('/:id', async (req, res) => {
    const userId = id.parse(req.params.id);
    const { skill, page: currentPage } = z.object({ skill: z.enum(skills).default('WRITING'), page }).parse(req.query);
    const user = await db.user.findFirst({ where: { id: userId, role: 'LEARNER' }, select: learner });
    if (!user) throw new ApiError(404, 'Không tìm thấy học viên.');
    const [enrollments, records, counts] = await Promise.all([
      db.enrollment.findMany({
        where: { userId, course: { lessons: { some: { ...publishedLesson, contentType: { in: [...skills] } } } } },
        orderBy: { createdAt: 'desc' },
        select: {
          createdAt: true,
          course: { select: {
            id: true, title: true, level: true,
            lessons: { where: { ...publishedLesson, contentType: { in: [...skills] } }, distinct: ['contentType'], select: { contentType: true } },
          } },
        },
      }),
      db.studyAttempt.findMany({
        where: { ...submitted, userId, mode: skill },
        select: { id: true, submittedAt: true, lesson: { select: { title: true } },
          score: true, teacherReview: { select: { score: true, revision: true, publishedAt: true } },
          adminAiReview: { select: { feedback: true } } },
        orderBy: [{ submittedAt: 'desc' }, { id: 'desc' }],
        skip: (currentPage - 1) * limit,
        take: limit + 1,
      }),
      db.studyAttempt.groupBy({ by: ['mode'], where: { ...submitted, userId }, _count: { _all: true } }),
    ]);
    ok(res, {
      user,
      enrollments: enrollments.map(({ createdAt, course: { lessons, ...course } }) => ({
        createdAt, ...course, skills: lessons.map((lesson) => lesson.contentType),
      })),
      counts: { WRITING: 0, SPEAKING: 0, ...Object.fromEntries(counts.map((count) => [count.mode, count._count._all])) },
      items: records.slice(0, limit).map(({ teacherReview, adminAiReview, ...attempt }) => ({
        ...attempt,
        ...(skill === 'WRITING' ? { writingReview: teacherReview } : { speakingReview: teacherReview }),
        aiScore: attempt.score ?? z.object({ score: z.number() }).safeParse(adminAiReview?.feedback).data?.score,
      })),
      hasMore: records.length > limit,
    });
  });
  return router;
}

const transcriptLine = z.object({ startSec: z.number().nonnegative(), text: z.string() });
const transcriptData = z.object({ text: z.string(), segments: z.array(transcriptLine) });
const speakingResponse = z.object({
  audioId: z.string().optional(),
  assignment: z.string().nullish(),
  transcript: z.string().nullish(),
  text: z.string().nullish(),
  segments: z.array(z.unknown()).optional(),
});

export function adminSpeaking(db: PrismaClient, config: Config, auth: RequestHandler, aiLimit: RequestHandler) {
  const router = Router();
  router.use(auth, requireAdmin);

  async function find(rawId: unknown) {
    const attempt = await db.studyAttempt.findFirst({
      where: { id: id.parse(rawId), ...submitted, mode: 'SPEAKING' },
      include: {
        lesson: { select: { title: true, practice: true } },
        user: { select: { name: true } },
        adminAiReview: { select: { feedback: true, transcript: true } },
        teacherReview: { select: { ...teacherReviewResult, placementBand: true, revision: true, updatedAt: true } },
      },
    });
    if (!attempt) throw new ApiError(404, 'Không tìm thấy bài Speaking đã nộp.');
    const answer = speakingResponse.parse(attempt.response);
    const media = answer.audioId
      ? await db.studyMedia.findFirst({ where: { id: answer.audioId, ownerId: attempt.userId }, select: { id: true } })
      : null;
    return { attempt, answer, media };
  }

  router.get('/:id', async (req, res) => {
    const { attempt, answer, media } = await find(req.params.id);
    const speechSegments = await db.speechSegment.findMany({
      where: { attemptId: attempt.id },
      select: { kind: true, data: true },
      orderBy: [{ sequence: 'asc' }, { id: 'asc' }],
    });
    const transcript = transcriptData.safeParse(attempt.adminAiReview?.transcript).data;
    const lines = (answer.segments?.length ? answer.segments : speechSegments.filter((row) => row.kind === 'transcript').map((row) => row.data))
      .flatMap((raw) => {
        const line = transcriptLine.safeParse(raw);
        return line.success ? [line.data] : [];
      });
    ok(res, {
      id: attempt.id, userId: attempt.userId, studentName: attempt.user.name,
      lessonTitle: attempt.lesson.title, submittedAt: attempt.submittedAt,
      assignment: answer.assignment, hasAudio: Boolean(media), isPlacement: isPlacementLesson(attempt.lessonId, 'SPEAKING'),
      aiFeedback: attempt.adminAiReview?.feedback ?? attempt.feedback,
      review: attempt.teacherReview,
      transcript: transcript ?? { text: answer.transcript ?? answer.text ?? '', segments: lines },
      notes: speechSegments.filter((row) => row.kind === 'feedback').map((row) => row.data),
      ...aiCapabilities(config),
    });
  });

  router.get('/:id/audio', async (req, res) => {
    const { media } = await find(req.params.id);
    if (!media) throw new ApiError(404, 'Bản ghi không còn khả dụng.');
    const audio = await readAudio(db, config, media.id);
    res.type(audio.mimeType).send(Buffer.from(audio.data, 'base64'));
  });

  router.post(['/:id/ai-feedback', '/:id/transcript'], aiLimit, async (req, res) => {
    const { attempt, media } = await find(req.params.id);
    if (!media) throw new ApiError(404, 'Bản ghi không còn khả dụng.');
    const adminId = res.locals.user.id as string;
    if (req.path.endsWith('/ai-feedback')) {
      const existing = attempt.adminAiReview?.feedback ?? attempt.feedback;
      if (existing) return ok(res, { aiFeedback: existing });
      const feedback = await generateProductiveFeedback(db, config, attempt, adminId, 'speaking.admin.feedback');
      return ok(res, { aiFeedback: await saveAdminAnalysis(db, attempt.id, 'feedback', feedback) });
    }
    if (attempt.adminAiReview?.transcript) return ok(res, { transcript: attempt.adminAiReview.transcript });
    const audio = await readAudio(db, config, media.id);
    const result = await generate(trackAi(config, db, adminId, 'speaking.admin.transcription'), 'transcription',
      'Transcribe this English learner recording.', audio);
    const transcript = { text: result.segments.map((line) => line.text).join(' '), segments: result.segments };
    ok(res, { transcript: await saveAdminAnalysis(db, attempt.id, 'transcript', transcript) });
  });
  return router;
}
