import { Prisma, type PrismaClient } from '@prisma/client';
import type { Router } from 'express';
import { z } from 'zod';
import type { Config } from '../config.js';
import { ApiError, ok } from '../http.js';
import { recordStudy } from '../progress/study-day.js';
import { question } from '../services/learning-services.js';
import { requireOwnedAudio } from './audio.js';
import { generateProductiveFeedback, productiveInput, teacherReviewResult } from './feedback.js';
import { findLesson, publicQuestions, readPractice, studyId, type Question } from './lesson-content.js';

const objectiveInput = z.object({ answers: z.array(z.number().int().min(-1).max(4)).max(30) });

function grade(questions: Question[], answers: number[]) {
  if (answers.length !== questions.length || answers.some((answer, i) => answer >= questions[i].options.length)) {
    throw new ApiError(400, 'Danh sách lựa chọn không khớp với bài tập.');
  }
  const details = questions.map((question, i) => ({ ...question, selected: answers[i], correct: answers[i] === question.answer }));
  const correct = details.filter(item => item.correct).length;
  return { correct, total: details.length, score: Math.round(correct * 100 / details.length), details };
}

export function registerAttemptRoutes(router: Router, db: PrismaClient, config: Config) {
  router.get('/lessons/:id/attempts', async (req, res) => {
    const userId = res.locals.user.id as string;
    const lesson = await findLesson(db, studyId.parse(req.params.id), userId);
    const attempts = await db.studyAttempt.findMany({
      where: { userId, lessonId: lesson.id },
      orderBy: { updatedAt: 'desc' },
      take: 30,
      include: { teacherReview: { select: teacherReviewResult } },
    });
    ok(res, attempts.map(({ teacherReview, ...attempt }) => ({
      ...attempt,
      ...(attempt.mode === 'WRITING' && { writingReview: teacherReview?.publishedAt ? teacherReview : null }),
      ...(attempt.mode === 'SPEAKING' && { speakingReview: teacherReview?.publishedAt ? teacherReview : null }),
    })));
  });

  router.post('/lessons/:id/assessment', async (req, res) => {
    const userId = res.locals.user.id as string;
    const lesson = await findLesson(db, studyId.parse(req.params.id), userId);
    const { questions } = readPractice(lesson.practice);
    if (lesson.status !== 'PUBLISHED' || !questions.length) throw new ApiError(400, 'Bài chưa xuất bản hoặc chưa có câu hỏi.');
    const { answers } = objectiveInput.parse(req.body);
    const result = grade(questions, answers);
    const attempt = await db.$transaction(async (tx) => {
      const item = await tx.studyAttempt.create({ data: { userId, lessonId: lesson.id, mode: 'ASSESSMENT', state: 'COMPLETED',
        response: { answers }, feedback: result, score: result.score } });
      await recordStudy(tx, userId);
      return item;
    });
    ok(res, attempt, 201);
  });

  router.post('/lessons/:id/submission', async (req, res) => {
    const userId = res.locals.user.id as string;
    const lesson = await findLesson(db, studyId.parse(req.params.id), userId);
    if (lesson.status !== 'PUBLISHED' || !['SPEAKING', 'WRITING'].includes(lesson.contentType)) {
      throw new ApiError(400, 'Bài này không nhận bài nộp.');
    }
    const input = productiveInput.parse(req.body);
    const speaking = lesson.contentType === 'SPEAKING';
    if (input.audioId) {
      if (!speaking) throw new ApiError(400, 'Bài viết không nhận bản ghi âm.');
      await requireOwnedAudio(db, input.audioId, userId);
    }
    if (input.submit && (speaking ? !input.audioId : !input.text)) throw new ApiError(400, 'Cần có nội dung trước khi nộp bài.');
    const scope = { userId, lessonId: lesson.id, mode: lesson.contentType, state: 'DRAFT' };
    const response = { text: input.text, ...(input.audioId ? { audioId: input.audioId } : {}),
      ...(input.submit ? { assignment: `${lesson.title}\n${readPractice(lesson.practice).body}` } : {}),
    };
    const attempt = await db.$transaction(async tx => {
      const data = { response, state: input.submit ? 'SUBMITTED' : 'DRAFT', submittedAt: input.submit ? new Date() : undefined };
      let item;
      if (input.attemptId) {
        const changed = await tx.studyAttempt.updateMany({ where: { id: input.attemptId, ...scope }, data });
        if (!changed.count) throw new ApiError(409, 'Bản nháp đã được nộp hoặc không còn tồn tại.');
        item = await tx.studyAttempt.findUniqueOrThrow({ where: { id: input.attemptId } });
      } else {
        item = await tx.studyAttempt.create({ data: { ...scope, ...data } });
      }
      if (input.submit) await recordStudy(tx, userId);
      return item;
    });
    ok(res, attempt, input.attemptId ? 200 : 201);
  });

  router.post('/attempts/:id/feedback', async (req, res) => {
    const userId = res.locals.user.id as string;
    const attemptId = studyId.parse(req.params.id);
    const attempt = await db.studyAttempt.findFirst({ where: { id: attemptId, userId, state: 'SUBMITTED', mode: { in: ['WRITING', 'SPEAKING'] } },
      include: { lesson: { select: { title: true, practice: true } } } });
    if (!attempt) throw new ApiError(409, 'Bài nộp chưa sẵn sàng để chấm.');
    const result = await generateProductiveFeedback(db, config, attempt, userId, attempt.mode.toLowerCase() + '.feedback');
    const changed = await db.studyAttempt.updateMany({ where: { id: attemptId, userId, state: 'SUBMITTED' },
      data: { feedback: result, score: result.score, state: 'COMPLETED', completedAt: new Date() } });
    if (!changed.count) throw new ApiError(409, 'Bài đã được chấm. Tải lại lịch sử để xem kết quả.');
    ok(res, await db.studyAttempt.findUniqueOrThrow({ where: { id: attemptId } }));
  });

  router.post('/quizzes', async (req, res) => {
    const userId = res.locals.user.id as string;
    const { mode } = z.object({ mode: z.enum(['QUIZ', 'EXAM']) }).parse(req.body);
    const sources = await db.contentItem.findMany({ where: { ownerId: null, status: 'PUBLISHED', practice: { not: Prisma.DbNull }, course: { language: 'en' } },
      select: { practice: true }, orderBy: { id: 'asc' }, take: 100 });
    const bank = sources.flatMap(source => readPractice(source.practice).questions);
    for (let i = bank.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [bank[i], bank[j]] = [bank[j], bank[i]];
    }
    const questions = bank.slice(0, mode === 'EXAM' ? 20 : 5);
    if (!questions.length) throw new ApiError(409, 'Ngân hàng câu hỏi chưa có dữ liệu.');
    const quiz = await db.quizAttempt.create({ data: { userId, mode, questions, expiresAt: mode === 'EXAM' ? new Date(Date.now() + 10 * 60_000) : null } });
    ok(res, { id: quiz.id, mode, expiresAt: quiz.expiresAt, questions: publicQuestions(questions) }, 201);
  });

  router.get('/quizzes', async (_req, res) => {
    ok(res, await db.quizAttempt.findMany({ where: { userId: res.locals.user.id },
      select: { id: true, mode: true, result: true, expiresAt: true, createdAt: true }, orderBy: { createdAt: 'desc' }, take: 30 }));
  });

  router.get('/quizzes/:id', async (req, res) => {
    const quiz = await db.quizAttempt.findFirst({ where: { id: studyId.parse(req.params.id), userId: res.locals.user.id } });
    if (!quiz) throw new ApiError(404, 'Không tìm thấy lượt làm bài.');
    ok(res, { id: quiz.id, mode: quiz.mode, expiresAt: quiz.expiresAt, questions: publicQuestions(z.array(question).parse(quiz.questions)), result: quiz.result });
  });

  router.post('/quizzes/:id/submit', async (req, res) => {
    const userId = res.locals.user.id as string;
    const quiz = await db.quizAttempt.findFirst({ where: { id: studyId.parse(req.params.id), userId } });
    if (!quiz) throw new ApiError(404, 'Không tìm thấy lượt làm bài.');
    if (quiz.result) return ok(res, quiz.result);
    const { answers } = objectiveInput.parse(req.body);
    const now = new Date();
    if (quiz.expiresAt && quiz.expiresAt <= now) throw new ApiError(409, 'Bài thi đã hết giờ.');
    const result = grade(z.array(question).parse(quiz.questions), answers);
    await db.$transaction(async tx => {
      const changed = await tx.quizAttempt.updateMany({ where: { id: quiz.id, userId, result: { equals: Prisma.DbNull },
        OR: [{ expiresAt: null }, { expiresAt: { gt: now } }] }, data: { result } });
      if (!changed.count) throw new ApiError(409, 'Lượt làm bài đã thay đổi. Mở lại bài để xem kết quả.');
      await recordStudy(tx, userId);
    });
    ok(res, result);
  });
}
