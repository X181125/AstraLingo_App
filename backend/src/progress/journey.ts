import { type Prisma, type PrismaClient } from '@prisma/client';
import { Router, type RequestHandler } from 'express';
import { z } from 'zod';
import { journeyLevels, units, type JourneyLevel } from '../../prisma/curriculum.js';
import { ApiError, ok } from '../http.js';

import { detachPlacement, lockLearner } from './learner-level.js';

const levelField = z.enum(journeyLevels);
const masteryScore = 70;
const skills = ['reading', 'listening', 'speaking', 'writing'] as const;
type Skill = typeof skills[number];
type LessonStatus = 'locked' | 'available' | 'completed' | 'in_review';
type Lesson = { id: string; title: string; skill: Skill; minutes: number; status: LessonStatus };
type Milestone = {
  id: string; title: string; description: string; status: 'completed' | 'current' | 'locked'; lessons: Lesson[];
};

function syllabus(level: JourneyLevel) {
  const planned = units.filter(unit => unit.level === level).map(unit => ({
    id: unit.id, lessonIds: skills.map(skill => `${unit.id}-${skill}`),
  }));
  if (level === 'A1') {
    // Keep the existing four beginner lesson IDs so earlier attempts still contribute.
    planned.unshift({id: 'english-first-steps', lessonIds: [1, 2, 3, 4].map(n => `english-first-steps-${n}`)});
  }
  return planned;
}

async function readJourney(db: Prisma.TransactionClient, userId: string, level: JourneyLevel) {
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
  const byId = new Map(entries.map(lesson => [lesson.id, lesson]));
  const passedIds = new Set(passed.map(row => row.lessonId));
  const pendingIds = new Set(pending.map(row => row.lessonId));
  const milestones: Milestone[] = [];
  let unlocked = true;
  for (const unit of planned) {
    const lessons: Lesson[] = unit.lessonIds.map((id, index) => {
      const lesson = byId.get(id);
      const skill = skills[index];
      if (!lesson || lesson.course.id !== unit.id || lesson.contentType !== skill.toUpperCase()) {
        throw new ApiError(503, 'Lộ trình đang cập nhật nội dung. Vui lòng tải lại sau.');
      }
      let status: LessonStatus = 'locked';
      if (unlocked) {
        status = passedIds.has(id) ? 'completed' : pendingIds.has(id) ? 'in_review' : 'available';
      }
      return { id, title: lesson.title, minutes: lesson.minutes, skill, status };
    });
    const course = byId.get(unit.lessonIds[0])!.course;
    const completed = lessons.every(lesson => lesson.status === 'completed');
    milestones.push({ ...course, status: unlocked ? completed ? 'completed' : 'current' : 'locked', lessons });
    unlocked = completed;
  }
  const nextLevel = journeyLevels[journeyLevels.indexOf(level) + 1] ?? null;
  const nextLesson = milestones.flatMap(unit => unit.lessons).find(lesson => lesson.status === 'available') ?? null;
  return { level, milestones, nextLesson, nextLevel, canAdvance: Boolean(nextLevel && milestones.length && unlocked), masteryScore };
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
