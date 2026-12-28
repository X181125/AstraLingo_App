import { ContentStatus, ContentType, Prisma, type PrismaClient } from '@prisma/client';
import { Router, type RequestHandler } from 'express';
import { z } from 'zod';
import type { Config } from '../config.js';
import { lessonAtLevel } from '../courses/course-discovery.js';
import { ApiError, ok } from '../http.js';
import { registerAttemptRoutes } from './attempts.js';
import { requireOwnedAudio, registerAudioRoutes } from './audio.js';
import { findLesson, findOwnedLesson, practiceFields, publicQuestions, readPractice, studyId } from './lesson-content.js';

const skill = z.enum(ContentType);
const marks = z.enum(['HIGHLIGHT', 'NOTE', 'BOOKMARK']);
const lessonFields = z.object({
  courseId: studyId,
  contentType: skill,
  title: z.string().trim().min(2).max(120),
  ...practiceFields.shape,
});
const writeLesson = lessonFields.extend({ status: z.enum(ContentStatus).optional(), isPublic: z.boolean().optional() });
const lessonSelect = {
  id: true, courseId: true, title: true, contentType: true, status: true, ownerId: true, isPublic: true, preview: true,
} satisfies Prisma.ContentItemSelect;

export function studyRouter(db: PrismaClient, config: Config, auth: RequestHandler) {
  const router = Router();
  router.use(auth);

  router.get('/lessons', async (req, res) => {
    const input = z.object({
      view: z.enum(['explore', 'mine']).default('explore'),
      skill: skill.optional(),
      forLevel: z.literal('me').optional(),
      q: z.string().trim().max(100).optional(),
      courseId: studyId.optional(),
      page: z.coerce.number().int().min(1).max(1000).default(1),
    }).parse(req.query);
    const userId = res.locals.user.id as string;
    const scope = input.view === 'mine' ? { ownerId: userId } : {
      status: ContentStatus.PUBLISHED,
      OR: [{ ownerId: null }, { isPublic: true }, { ownerId: userId }],
      practice: { not: Prisma.DbNull },
    };
    const items = await db.contentItem.findMany({
      where: {
        ...scope, course: { language: 'en' },
        ...(input.forLevel && input.view === 'explore' ? { AND: [lessonAtLevel(res.locals.user.level)] } : {}),
        ...(input.skill ? { contentType: input.skill } : {}),
        ...(input.courseId ? { courseId: input.courseId } : {}),
        ...(input.q ? { title: { contains: input.q, mode: 'insensitive' } } : {}),
      },
      select: lessonSelect, orderBy: [{ order: 'asc' }, { id: 'asc' }], skip: (input.page - 1) * 24, take: 25,
    });
    ok(res, { items: items.slice(0, 24), hasMore: items.length > 24 });
  });

  router.get('/lessons/:id', async (req, res) => {
    const userId = res.locals.user.id as string;
    const lesson = await findLesson(db, studyId.parse(req.params.id), userId);
    const { body, questions, audioId, transcript } = readPractice(lesson.practice);
    const { practice: _practice, ...info } = lesson;
    const audioUrl = lesson.detail && typeof lesson.detail === 'object' && !Array.isArray(lesson.detail) ? lesson.detail.audioUrl : undefined;
    ok(res, { ...info, body, audioId, audioUrl, transcript, questions: publicQuestions(questions) });
  });

  router.get('/lessons/:id/edit', async (req, res) => {
    const lesson = await findOwnedLesson(db, studyId.parse(req.params.id), res.locals.user.id);
    ok(res, { courseId: lesson.courseId, title: lesson.title, contentType: lesson.contentType, status: lesson.status,
      isPublic: lesson.isPublic, ...readPractice(lesson.practice) });
  });

  function lessonData(input: z.infer<typeof lessonFields>) {
    const { courseId, contentType, title } = input;
    const practice = practiceFields.parse(input);
    return { courseId, contentType, title, practice, preview: practice.body.slice(0, 240) };
  }

  async function validateLesson(input: z.infer<typeof lessonFields>, userId: string) {
    const course = await db.course.findFirst({ where: { id: input.courseId, language: 'en' }, select: { id: true } });
    if (!course) throw new ApiError(404, 'Không tìm thấy khóa học.');
    if (input.audioId) {
      if (input.contentType !== 'LISTENING') throw new ApiError(400, 'Chỉ bài nghe cần tệp âm thanh.');
      await requireOwnedAudio(db, input.audioId, userId);
    }
    if (input.transcript.some((part, i) => i > 0 && part.second <= input.transcript[i - 1].second)) {
      throw new ApiError(400, 'Các mốc transcript phải tăng dần.');
    }
  }

  router.post('/lessons', async (req, res) => {
    const input = writeLesson.parse(req.body);
    const ownerId = res.locals.user.id as string;
    await validateLesson(input, ownerId);
    const data = lessonData(input);
    const lesson = await db.contentItem.create({
      data: { ...data, id: crypto.randomUUID(), ownerId, order: 100, minutes: 10,
        status: input.status ?? 'DRAFT', isPublic: input.status === 'PUBLISHED' && Boolean(input.isPublic) }, select: lessonSelect,
    });
    ok(res, lesson, 201);
  });

  router.put('/lessons/:id', async (req, res) => {
    const userId = res.locals.user.id as string;
    const lesson = await findOwnedLesson(db, studyId.parse(req.params.id), userId);
    const input = writeLesson.parse(req.body);
    await validateLesson(input, userId);
    const contentChanged = lesson.contentType !== input.contentType;
    if (contentChanged) throw new ApiError(400, 'Tạo bài mới để đổi kỹ năng và giữ lịch sử của bài hiện tại.');
    const status = input.status ?? lesson.status;
    const data = { ...lessonData(input), status, isPublic: status === 'PUBLISHED' && (input.isPublic ?? lesson.isPublic) };
    ok(res, await db.contentItem.update({ where: { id: lesson.id, ownerId: userId }, data, select: lessonSelect }));
  });

  router.patch('/lessons/:id/status', async (req, res) => {
    const userId = res.locals.user.id as string;
    const lesson = await findOwnedLesson(db, studyId.parse(req.params.id), userId);
    const input = z.object({ status: z.enum(ContentStatus), isPublic: z.boolean().default(false) }).parse(req.body);
    const data = { status: input.status, isPublic: input.status === 'PUBLISHED' && input.isPublic };
    ok(res, await db.contentItem.update({ where: { id: lesson.id, ownerId: userId }, data, select: lessonSelect }));
  });

  router.post('/lessons/:id/clone', async (req, res) => {
    const ownerId = res.locals.user.id as string;
    const source = await findLesson(db, studyId.parse(req.params.id), ownerId);
    const { audioId, ...practice } = readPractice(source.practice);
    const audio = audioId && source.ownerId === ownerId ? { audioId } : {};
    const { courseId, title, preview, minutes, contentType } = source;
    ok(res, await db.contentItem.create({
      data: { id: crypto.randomUUID(), ownerId, courseId, title: `Bản sao · ${title}`.slice(0, 120), preview,
        minutes, contentType, practice: { ...practice, ...audio }, order: 100, status: 'DRAFT' },
      select: lessonSelect,
    }), 201);
  });

  router.post('/lessons/:id/report', async (req, res) => {
    const userId = res.locals.user.id as string;
    const lesson = await findLesson(db, studyId.parse(req.params.id), userId);
    if (!lesson.isPublic || !lesson.ownerId || lesson.ownerId === userId) throw new ApiError(400, 'Chỉ báo cáo bài công khai của người khác.');
    const { reason } = z.object({ reason: z.string().trim().min(5).max(500) }).parse(req.body);
    await db.contentReport.upsert({ where: { userId_lessonId: { userId, lessonId: lesson.id } },
      create: { userId, lessonId: lesson.id, reason }, update: { reason } });
    ok(res, { reported: true });
  });

  router.get('/lessons/:id/annotations', async (req, res) => {
    const userId = res.locals.user.id as string;
    const lesson = await findLesson(db, studyId.parse(req.params.id), userId);
    ok(res, await db.annotation.findMany({ where: { userId, lessonId: lesson.id, archived:false }, orderBy: [{pinned:'desc'},{createdAt:'desc'}], take: 100 }));
  });

  router.post('/lessons/:id/annotations', async (req, res) => {
    const userId = res.locals.user.id as string;
    const lesson = await findLesson(db, studyId.parse(req.params.id), userId);
    if (!['READING', 'LISTENING'].includes(lesson.contentType)) throw new ApiError(400, 'Ghi chú có trong bài đọc và bài nghe.');
    const data = z.object({ kind: marks, quote: z.string().trim().max(500).default(''), note: z.string().trim().max(1000).default('') }).parse(req.body);
    const practice = readPractice(lesson.practice);
    if (data.kind === 'HIGHLIGHT' && !data.quote || data.kind === 'NOTE' && !data.note) throw new ApiError(400, 'Hãy nhập nội dung cần lưu.');
    if (data.quote && ![practice.body, ...practice.transcript.map(part => part.text)].some(text => text.includes(data.quote))) {
      throw new ApiError(400, 'Đoạn trích phải nằm trong bài.');
    }
    ok(res, await db.annotation.create({ data: { userId, lessonId: lesson.id, ...data } }), 201);
  });

  router.delete('/annotations/:id', async (req, res) => {
    const result = await db.annotation.deleteMany({ where: { id: studyId.parse(req.params.id), userId: res.locals.user.id } });
    if (!result.count) throw new ApiError(404, 'Không tìm thấy ghi chú.');
    ok(res, { deleted: true });
  });

  router.get('/words', async (_req, res) => {
    ok(res, await db.savedWord.findMany({ where: { userId: res.locals.user.id }, orderBy: { createdAt: 'desc' }, take: 200 }));
  });

  router.put('/words', async (req, res) => {
    const userId = res.locals.user.id as string;
    const { word, meaning } = z.object({
      word: z.string().trim().min(1).max(120).toLowerCase(), meaning: z.string().trim().max(500).default(''),
    }).parse(req.body);
    ok(res, await db.savedWord.upsert({ where: { userId_word: { userId, word } }, create: { userId, word, meaning }, update: { meaning } }));
  });

  router.delete('/words', async (req, res) => {
    const { word } = z.object({ word: z.string().trim().min(1).max(120).toLowerCase() }).parse(req.query);
    await db.savedWord.deleteMany({ where: { userId: res.locals.user.id, word } });
    ok(res, { deleted: true });
  });

  registerAttemptRoutes(router, db, config);
  registerAudioRoutes(router, db, config);
  return router;
}
