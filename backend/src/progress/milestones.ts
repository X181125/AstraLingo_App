import { journeyLevels, units, type JourneyLevel } from '../../prisma/curriculum.js';
import { ApiError } from '../http.js';

export const masteryScore = 70;
const skills = ['reading', 'listening', 'speaking', 'writing'] as const;
type Skill = typeof skills[number];
type LessonStatus = 'locked' | 'available' | 'completed' | 'in_review';
type Lesson = { id: string; title: string; skill: Skill; minutes: number; status: LessonStatus };
type Milestone = {
  id: string; title: string; description: string; status: 'completed' | 'current' | 'locked'; lessons: Lesson[];
};

export function syllabus(level: JourneyLevel) {
  const planned = units.filter(unit => unit.level === level).map(unit => ({
    id: unit.id, lessonIds: skills.map(skill => `${unit.id}-${skill}`),
  }));
  if (level === 'A1') {
    // Keep the existing four beginner lesson IDs so earlier attempts still contribute.
    planned.unshift({id: 'english-first-steps', lessonIds: [1, 2, 3, 4].map(n => `english-first-steps-${n}`)});
  }
  return planned;
}

type JourneyLesson = {
  id: string; title: string; minutes: number; contentType: string;
  course: { id: string; title: string; description: string };
};

export function buildJourney(level: JourneyLevel, planned: ReturnType<typeof syllabus>,
  entries: JourneyLesson[], passed: { lessonId: string }[], pending: { lessonId: string }[]) {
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
