import type { PrismaClient } from '@prisma/client';
import timing from './curriculum-audio.json' with { type: 'json' };
import { units } from './curriculum.js';

const skills = ['READING', 'LISTENING', 'SPEAKING', 'WRITING'] as const;
const clips: Record<string, {durationSec: number; transcript: {second: number; text: string}[]}> = timing;

export async function seedCurriculum(db: PrismaClient) {
  for (const unit of units) {
    const minutes = { A1: 5, A2: 6, B1: 8, B2: 10, C1: 12, C2: 15 }[unit.level];
    const course = {
      id: unit.id, title: unit.title, description: unit.description, language: 'en', level: unit.level,
      lessonsCount: skills.length, minutes: minutes * skills.length, categoryId: 'all-skills',
      accent: '#E9E3FB', illustration: 'planet',
    };
    const tasks = [unit.reading, unit.listening, unit.speaking, unit.writing];
    const clip = clips[unit.id];
    if (!clip || clip.transcript.map(line => line.text).join(' ') !== unit.listening.body) {
      throw new Error(`Missing or stale narration for ${unit.id}`);
    }
    await db.$transaction([
      db.course.upsert({where: {id: unit.id}, create: course, update: course}),
      ...skills.map((contentType, index) => {
        const { title, body, questions } = tasks[index];
        const id = `${unit.id}-${contentType.toLowerCase()}`;
        const listening = contentType === 'LISTENING';
        const lesson = {
          id, courseId: unit.id, order: index + 1, title, contentType, minutes, levelCode: unit.level,
          preview: body.slice(0, 180), practice: { body, questions, transcript: listening ? clip.transcript : [] },
          ...(listening && {detail: {audioUrl: `/api/media/listening/${unit.id}.mp3`, durationSec: clip.durationSec}}),
        };
        return db.contentItem.upsert({where: {id}, create: lesson, update: lesson});
      }),
    ]);
  }
}
