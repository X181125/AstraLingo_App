import { type Prisma, type PrismaClient } from '@prisma/client';
import { Router, type RequestHandler } from 'express';
import { z } from 'zod';
import { journeyLevels, type JourneyLevel } from '../../prisma/curriculum.js';
import { ApiError, ok } from '../http.js';
import { detachPlacement, lockLearner } from './learner-level.js';
import { buildJourney, masteryScore, syllabus } from './milestones.js';

const levelField = z.enum(journeyLevels);

export async function readJourney(db: Prisma.TransactionClient, userId: string, level: JourneyLevel) {
  const planned = syllabus(level);
  const lessonIds = planned.flatMap(unit => unit.lessonIds);
  const scope = { userId, lessonId: { in: lessonIds } };
  const [entries, passed, pending] = await Promise.all([
    db.contentItem.findMany({
      where: { id: { in: lessonIds }, course: { language: 'en', level }, ownerId: null, status: 'PUBLISHED' },
      select: {id: true, title: true, contentType: true, minutes: true, course: { select: { id: true, title: true, description: true } }},
    }),
    db.studyAttempt.findMany({
      where: { ...scope, OR: [
        { mode: { in: ['ASSESSMENT', 'READING', 'LISTENING'] }, state: 'COMPLETED', score: { gte: masteryScore },
          lesson: {contentType: {in: ['READING', 'LISTENING']}} },
        { mode: { in: ['SPEAKING', 'WRITING'] }, submittedAt: {not: null},
          teacherReview: { publishedAt: {not: null}, score: {gte: masteryScore} } },
      ]}, distinct: ['lessonId'], select: { lessonId: true },
    }),
    db.studyAttempt.findMany({
      where: { ...scope, mode: {in: ['SPEAKING', 'WRITING']}, submittedAt: {not: null},
        OR: [{teacherReview: null}, {teacherReview: {publishedAt: null}}] },
      distinct: ['lessonId'], select: {lessonId: true},
    }),
  ]);
  return buildJourney(level, planned, entries, passed, pending);
}

export function journeyRoutes(db: PrismaClient, auth: RequestHandler) {
  const router = Router();
  router.get('/journey', auth, async (_req, res) => {
    const {id, level} = res.locals.user;
    ok(res, await readJourney(db, id, levelField.parse(level)));
  });
  router.post('/journey/advance', auth, async (req, res) => {
    const {level} = z.object({level: levelField}).parse(req.body);
    const userId: string = res.locals.user.id;
    const nextLevel = journeyLevels[journeyLevels.indexOf(level) + 1];
    const journey = await db.$transaction(async tx => {
      await lockLearner(tx, userId);
      const user = await tx.user.findUniqueOrThrow({where: {id: userId}, select: {level: true}});
      // A retry after a successful advancement returns the current path.
      if (nextLevel && user.level === nextLevel) return readJourney(tx, userId, nextLevel);
      if (user.level !== level) throw new ApiError(409, 'Trình độ đã thay đổi. Hãy tải lại lộ trình.');
      const current = await readJourney(tx, userId, level);
      if (!current.canAdvance || !nextLevel) throw new ApiError(409, 'Chưa thể chuyển sang cấp tiếp theo.');
      const changed = await tx.user.updateMany({where: {id: userId, level}, data: {level: nextLevel}});
      if (!changed.count) throw new ApiError(409, 'Trình độ đã thay đổi. Hãy tải lại lộ trình.');
      await detachPlacement(tx, userId);
      return readJourney(tx, userId, nextLevel);
    });
    ok(res, journey);
  });
  return router;
}
