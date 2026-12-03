import assert from 'node:assert/strict';
import type { Express } from 'express';
import type { PrismaClient } from '@prisma/client';
import request from 'supertest';
import { journeyLevels } from '../prisma/curriculum.js';

type Lesson = {id: string; skill: string; status: string};
type Unit = {id: string; status: string; lessons: Lesson[]};
type Path = {level: string; milestones: Unit[]; nextLesson: Lesson | null; nextLevel: string | null; canAdvance: boolean};

export async function verifyJourneys(app: Express, db: PrismaClient) {
  const api = request(app);
  await api.get('/api/journey').expect(401);
  const session = (await api.post('/api/auth/register')
    .send({name: 'Journey test', email: 'journey@example.test', password: 'Valid@12345'}).expect(201)).body.data;
  const headers = {Authorization: 'Bearer ' + session.token};
  const userId = session.user.id;
  const path = async (): Promise<Path> => (await api.get('/api/journey').set(headers).expect(200)).body.data;
  const advance = (level: string) => api.post('/api/journey/advance').set(headers).send({level});
  for (const level of journeyLevels) {
    await db.user.update({where: {id: userId}, data: {level}});
    const current = await path();
    assert.equal(current.level, level);
    const courses = (await api.get('/api/me/courses?level=A1').set(headers).expect(200)).body.data.items;
    assert.ok(courses.length && courses.every((course: {level: string}) => course.level === level));
    const discover = (await api.get('/api/study/lessons?forLevel=me').set(headers).expect(200)).body.data.items;
    const ids = discover.map((row: {id: string}) => row.id);
    const entries = await db.contentItem.findMany({where: {id: {in: ids}}, include: {course: true}});
    assert.ok(entries.length && entries.every(row => (row.levelCode ?? row.course.level) === level));

    assert.equal(current.milestones.length, 2);
    assert.equal(current.nextLevel, journeyLevels[journeyLevels.indexOf(level) + 1] ?? null);
    assert.deepEqual(current.milestones.map(unit => unit.status), ['current', 'locked']);
    for (const unit of current.milestones) {
      assert.deepEqual(unit.lessons.map(lesson => lesson.skill), ['reading', 'listening', 'speaking', 'writing']);
      for (const lesson of unit.lessons) {
        const data = (await api.get('/api/study/lessons/' + lesson.id).set(headers).expect(200)).body.data;
        assert.equal(data.contentType.toLowerCase(), lesson.skill);
        assert.ok(data.body);
        if (lesson.skill === 'listening') {
          assert.ok(data.questions.length >= 2);
          assert.ok(data.transcript.length >= 2);
          await api.head(data.audioUrl).expect(200).expect('Content-Type', /audio/);
        }
      }
    }
    await advance(level).expect(409);
  }
  await db.user.update({where: {id: userId}, data: {level: 'A1'}});
  const {milestones} = await path();
  for (const [unitIndex, unit] of milestones.entries()) {
    const [read, listen, speak, write] = unit.lessons;
    // A low result, drafts and the learner's provisional AI score cannot unlock a milestone.
    await db.studyAttempt.create({data: {userId, lessonId: read.id, mode: 'ASSESSMENT', state: 'COMPLETED', response: {}, score: 69}});
    await db.studyAttempt.create({data: {userId, lessonId: speak.id, mode: 'SPEAKING', state: 'DRAFT', response: {}}});
    assert.equal((await path()).nextLesson?.id, read.id);
    for (const lesson of [read, listen]) {
      const row = await db.contentItem.findUniqueOrThrow({where: {id: lesson.id}});
      const questions = (row.practice as {questions: {answer: number}[]}).questions;
      await api.post('/api/study/lessons/' + lesson.id + '/assessment').set(headers)
        .send({answers: questions.map(q => q.answer)}).expect(201);
    }
    for (const lesson of [speak, write]) {
      const attempt = await db.studyAttempt.create({data: {
        userId, lessonId: lesson.id, mode: lesson.skill.toUpperCase(), state: 'COMPLETED', submittedAt: new Date(),
        response: {}, score: 95,
      }});
      const state = async () => (await path()).milestones[unitIndex].lessons.find(row => row.id === lesson.id)?.status;
      assert.equal(await state(), 'in_review');
      await db.teacherReview.create({data: {attemptId: attempt.id, score: 80, comment: 'Draft', criteria: []}});
      assert.equal(await state(), 'in_review');
      await db.teacherReview.update({where: {attemptId: attempt.id}, data: {score: 65, publishedAt: new Date()}});
      assert.equal(await state(), 'available');
      const retry = await db.studyAttempt.create({data: {
        userId, lessonId: lesson.id, mode: lesson.skill.toUpperCase(), state: 'SUBMITTED', submittedAt: new Date(),
        response: {}, teacherReview: {create: {score: 70, comment: 'Meets the task', criteria: [], publishedAt: new Date()}},
      }});
      assert.ok(retry.id);
      assert.equal(await state(), 'completed');
    }
    const done = await path();
    assert.equal(done.milestones[unitIndex].status, 'completed');
    if (unitIndex === 0) {
      assert.equal(done.nextLesson?.id, milestones[1].lessons[0].id);
      await advance('A1').expect(409);
    } else {
      assert.equal(done.nextLesson, null);
      assert.equal(done.canAdvance, true);
    }
  }
  for (let retry = 0; retry < 2; retry++) {
    const response = await advance('A1').expect(200);
    assert.equal(response.body.data.level, 'A2');
  }
  await advance('B2').expect(409);
}
