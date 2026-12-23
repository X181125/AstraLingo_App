import { cefrLevels } from '../progress/learner-level.js';
import { Router, type RequestHandler } from 'express';
import type { Prisma, PrismaClient } from '@prisma/client';
import { z } from 'zod';
import { ok } from '../http.js';

const filters = z.object({
  q: z.string().trim().max(100).default(''),
  category: z.string().max(30).optional(),
  level: z.enum(cefrLevels).optional(),
  language: z.literal('en').optional(),
  page: z.coerce.number().int().min(1).max(10000).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
});

export function courseDiscovery(db: PrismaClient, auth: RequestHandler) {
  const router = Router();
  const categories: RequestHandler = async (_req, res) => {
    const courses = { language: 'en', level: res.locals.user?.level };
    const rows = await db.category.findMany({
      where: res.locals.user ? { courses: { some: courses } } : undefined,
      orderBy: { order: 'asc' },
      include: { _count: { select: { courses: { where: courses } } } },
    });
    ok(res, rows);
  };
  const courses: RequestHandler = async (req, res) => {
    const { q, category, level, page, limit } = filters.parse(req.query);
    const where: Prisma.CourseWhereInput = {
      language: 'en', level: res.locals.user?.level ?? level, categoryId: category,
      ...(q && { OR: [{ title: { contains: q, mode: 'insensitive' } }, { description: { contains: q, mode: 'insensitive' } }] }),
    };
    const [items, total] = await db.$transaction([
      db.course.findMany({
        where, include: { category: true }, orderBy: [{ featured: 'desc' }, { id: 'asc' }],
        skip: (page - 1) * limit, take: limit,
      }),
      db.course.count({ where }),
    ]);
    ok(res, { items, total, page, hasMore: page * limit < total });
  };
  router.get('/categories', categories);
  router.get('/courses', courses);
  router.get('/me/categories', auth, categories);
  router.get('/me/courses', auth, courses);
  return router;
}

export function lessonAtLevel(level: string): Prisma.ContentItemWhereInput {
  return { OR: [{ levelCode: level }, { levelCode: null, course: { level } }] };
}
