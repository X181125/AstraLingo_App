import { Router, type RequestHandler } from 'express';
import { Prisma, type PrismaClient } from '@prisma/client';
import { ApiError, ok } from '../http.js';

export function enrollmentRoutes(db: PrismaClient, authenticated: RequestHandler) {
  const router = Router();
  router.get('/courses/:id', async (req, res) => {
    const course = await db.course.findUnique({ where: { id: String(req.params.id) }, include: { category: true, lessons: {
      where: { status: 'PUBLISHED', ownerId: null }, orderBy: { order: 'asc' },
      select: { id: true, courseId: true, title: true, contentType: true, status: true, order: true, minutes: true, preview: true, practice: true },
    } } });
    if (!course || course.language !== 'en') throw new ApiError(404, 'Không tìm thấy khóa học.');
    ok(res, { ...course, lessons: course.lessons.map(({ practice, ...lesson }) => ({ ...lesson, hasPractice: practice !== null })) });
  });
  router.get('/me/enrollments', authenticated, async (_req, res) => {
    ok(res, await db.enrollment.findMany({ where: { userId: res.locals.user.id, course: { language: 'en' } }, include: { course: { include: { category: true } } }, orderBy: { createdAt: 'desc' } }));
  });
  router.post('/courses/:id/enroll', authenticated, async (req, res) => {
    const courseId = String(req.params.id);
    if (!await db.course.findFirst({ where: { id: courseId, language: 'en' } })) throw new ApiError(404, 'Không tìm thấy khóa học.');
    const userId = res.locals.user.id as string;
    try {
      ok(res, await db.enrollment.create({ data: { userId, courseId } }));
    } catch (error) {
      if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== 'P2002') throw error;
      ok(res, await db.enrollment.findUniqueOrThrow({ where: { userId_courseId: { userId, courseId } } }));
    }
  });
  return router;
}
