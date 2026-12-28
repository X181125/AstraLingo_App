import type { Prisma, PrismaClient, StudyAttempt } from '@prisma/client';
import { z } from 'zod';
import type { Config } from '../config.js';
import { trackAi } from '../services/ai-audit.js';
import { generate } from '../services/learning-services.js';
import { readAudio } from './audio.js';
import { studyId, readPractice } from './lesson-content.js';

export const productiveInput = z.object({
  attemptId: studyId.optional(),
  text: z.string().trim().max(15_000).default(''),
  audioId: studyId.optional(),
  submit: z.boolean(),
});

export const teacherReviewResult = {
  score: true, comment: true, criteria: true, suggestedText: true, publishedAt: true,
} as const;

export async function generateProductiveFeedback(
  db: PrismaClient,
  config: Config,
  attempt: StudyAttempt & { lesson: { title: string; practice: Prisma.JsonValue | null } },
  actorId: string,
  feature: string,
) {
  const response = productiveInput.pick({ text: true, audioId: true }).extend({ assignment: z.string().optional() }).parse(attempt.response);
  const assignment = response.assignment ?? `${attempt.lesson.title}\n${readPractice(attempt.lesson.practice).body}`;
  const prompt = `Assignment: ${assignment}\nStudent response: ${response.text}`;
  const media = response.audioId ? await readAudio(db, config, response.audioId) : undefined;
  const task = attempt.mode === 'SPEAKING' ? 'speaking-feedback' : 'writing-feedback';
  return generate(trackAi(config, db, actorId, feature), task, prompt, media);
}
