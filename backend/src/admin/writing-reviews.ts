import express, { Router, type RequestHandler } from 'express';
import { type Prisma, type PrismaClient } from '@prisma/client';
import { z } from 'zod';
import type { Config } from '../config.js';
import { ApiError, ok } from '../http.js';
import { aiCapabilities } from '../services/learning-services.js';
import { generateProductiveFeedback, teacherReviewResult } from '../study/feedback.js';
import { requireAdmin } from './admin-access.js';
import { saveAdminAnalysis } from './admin-ai.js';
import { lockLearner } from '../progress/learner-level.js';
import { isPlacementLesson, refreshPlacementAfterReview } from '../progress/placement.js';
import { placementBands } from '../progress/placement-bank.js';

const id = z.string().min(1).max(128);
const page = z.coerce.number().int().min(1).max(10000).default(1);
const size = 20;
type ReviewMode = 'WRITING' | 'SPEAKING';

const submitted = {
  state: { in: ['SUBMITTED', 'COMPLETED'] },
  submittedAt: { not: null },
} satisfies Prisma.StudyAttemptWhereInput;

const score = z.number().int().min(0).max(100);
const reviewInput = z.object({
  placementBand: z.enum(placementBands).optional(),
  score,
  comment: z.string().trim().min(1, 'Hãy nhập góp ý cho học viên.').max(4000),
  criteria: z.array(z.object({
    name: z.string().trim().min(1).max(120),
    score,
    comment: z.string().trim().max(500),
  })).max(8).default([]),
  suggestedText: z.string().trim().max(15000).optional(),
  revision: z.number().int().min(0).max(1_000_000_000),
  publish: z.boolean().default(false),
});

const learnerAttempt = {
  id: true,
  publicId: true,
  lesson: { select: { id: true, title: true } },
  submittedAt: true,
} as const;

const adminReview = { ...teacherReviewResult, placementBand: true, revision: true, updatedAt: true } as const;

export function adminReviews(db: PrismaClient, config: Config, auth: RequestHandler, aiLimit: RequestHandler, mode: ReviewMode) {
  const router = Router();
  const skill = mode === 'WRITING' ? 'Writing' : 'Speaking';
  const submission = { ...submitted, mode };
  router.use(auth, requireAdmin, express.json({ limit: '192kb' }));

  router.get('/', async (req, res) => {
    const query = z.object({ page, status: z.enum(['pending', 'published']).default('pending') }).parse(req.query);
    const inQueue = query.status === 'pending';
    const results = await db.studyAttempt.findMany({
      where: {
        ...submission,
        ...(inQueue
          ? { OR: [{ teacherReview: null }, { teacherReview: { publishedAt: null } }] }
          : { teacherReview: { publishedAt: { not: null } } }),
      },
      select: {
        ...learnerAttempt,
        user: { select: { name: true } },
        userId: true,
        teacherReview: { select: { publishedAt: true } },
      },
      orderBy: inQueue ? [{ submittedAt: 'asc' }, { id: 'asc' }] : [{ teacherReview: { publishedAt: 'desc' } }, { id: 'desc' }],
      skip: (query.page - 1) * size,
      take: size + 1,
    });
    const items = results.slice(0, size).map(({ user, teacherReview, ...row }) => ({
      ...row,
      studentName: user.name,
      reviewState: teacherReview?.publishedAt ? 'PUBLISHED' : teacherReview ? 'DRAFT' : 'PENDING',
    }));
    ok(res, { items, hasMore: results.length > size });
  });

  if (mode === 'WRITING') router.get('/:id', async (req, res) => {
    const attempt = await db.studyAttempt.findFirst({
      where: { id: id.parse(req.params.id), ...submission },
      select: {
        ...learnerAttempt,
        user: { select: { name: true } },
        userId: true,
        response: true,
        feedback: true,
        teacherReview: { select: adminReview },
        adminAiReview: { select: { feedback: true } },
      },
    });
    if (!attempt) throw new ApiError(404, 'Không tìm thấy bài Writing đã nộp.');
    const { user, feedback, teacherReview, adminAiReview, response, ...row } = attempt;
    const answer = z.object({ text: z.string(), assignment: z.string().optional() }).parse(response);
    ok(res, {
      ...row, ...answer, studentName: user.name, isPlacement: isPlacementLesson(row.lesson.id, mode),
      aiFeedback: adminAiReview?.feedback ?? feedback, review: teacherReview, ...aiCapabilities(config),
    });
  });

  if (mode === 'WRITING') router.post('/:id/ai-feedback', aiLimit, async (req, res) => {
    const attempt = await db.studyAttempt.findFirst({
      where: { id: id.parse(req.params.id), ...submission },
      include: { lesson: { select: { title: true, practice: true } }, adminAiReview: { select: { feedback: true } } },
    });
    if (!attempt) throw new ApiError(404, 'Không tìm thấy bài Writing đã nộp.');
    const existing = attempt.adminAiReview?.feedback ?? attempt.feedback;
    if (existing) return ok(res, { aiFeedback: existing });
    const result = await generateProductiveFeedback(db, config, attempt, res.locals.user.id, 'writing.admin.feedback');
    ok(res, { aiFeedback: await saveAdminAnalysis(db, attempt.id, 'feedback', result) });
  });

  router.put('/:id/review', async (req, res) => {
    const attemptId = id.parse(req.params.id);
    const { publish, revision, suggestedText, placementBand, ...review } = reviewInput.parse(req.body);
    const result = await db.$transaction(async (tx) => {
      const attempt = await tx.studyAttempt.findFirst({
        where: { id: attemptId, ...submission }, select: { id: true, lessonId: true, userId: true },
      });
      if (!attempt) throw new ApiError(404, 'Không tìm thấy bài ' + skill + ' đã nộp.');
      const placement = isPlacementLesson(attempt.lessonId, mode);
      if (placement && publish && !placementBand) throw new ApiError(400, 'Chọn mức A1–B2 cho bài đầu vào.');
      if (!placement && placementBand) throw new ApiError(400, 'Chỉ bài đầu vào mới dùng mức xếp lớp.');
      if (placement) await lockLearner(tx, attempt.userId);
      const data = {
        ...review, placementBand: placementBand ?? null, suggestedText: suggestedText || null, reviewerId: res.locals.user.id as string,
        publishedAt: publish ? new Date() : null, revision: revision + 1,
      };
      const changed = revision === 0
        ? await tx.teacherReview.createMany({ data: { ...data, attemptId }, skipDuplicates: true })
        : await tx.teacherReview.updateMany({ where: { attemptId, revision, publishedAt: null }, data });
      if (!changed.count) throw new ApiError(409, 'Phiếu chấm đã thay đổi hoặc đã gửi. Hãy tải lại bài nộp.');
      if (placement && publish) await refreshPlacementAfterReview(tx, attempt.userId);
      return tx.teacherReview.findUniqueOrThrow({ where: { attemptId }, select: adminReview });
    });
    ok(res, result);
  });
  return router;
}

export function learnerReviewResults(db: PrismaClient, auth: RequestHandler, mode: ReviewMode) {
  const router = Router();
  router.get('/', auth, async (req, res) => {
    const query = z.object({ page }).parse(req.query);
    const results = await db.teacherReview.findMany({
      where: { publishedAt: { not: null }, attempt: { userId: res.locals.user.id, mode } },
      select: { attempt: { select: learnerAttempt }, score: true, publishedAt: true },
      orderBy: [{ publishedAt: 'desc' }, { attemptId: 'desc' }],
      skip: (query.page - 1) * size,
      take: size + 1,
    });
    ok(res, { items: results.slice(0, size), hasMore: results.length > size });
  });
  router.get('/:id', auth, async (req, res) => {
    const item = await db.teacherReview.findFirst({
      where: {
        attemptId: id.parse(req.params.id),
        publishedAt: { not: null },
        attempt: { userId: res.locals.user.id, mode },
      },
      select: { ...teacherReviewResult, attempt: { select: { ...learnerAttempt, response: true } } },
    });
    if (!item) throw new ApiError(404, 'Không tìm thấy kết quả bài nộp.');
    const { attempt, ...review } = item;
    const { response, ...entry } = attempt;
    const answer = mode === 'WRITING'
      ? z.object({ text: z.string() }).parse(response)
      : z.object({ audioId: z.string().optional() }).parse(response);
    ok(res, { review, attempt: entry, ...answer });
  });
  return router;
}
