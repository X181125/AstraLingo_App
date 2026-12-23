import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import type { PrismaClient } from '@prisma/client';
import type { Express } from 'express';
import request from 'supertest';
import { scorePlacement } from '../src/progress/placement-bank.js';

const keyBySection = [
  [1, 0, 2], [0, 2, 1], [2, 1, 0], [1, 2, 0],
  [2, 0, 1], [1, 0, 2], [1, 0, 2], [2, 0, 1],
];
type Question = { id: string; skill: string; level: string; answer?: number; audioUrl?: string; passage?: string };

export async function testPlacement(app: Express, db: PrismaClient) {
  const login = async (name: string) => {
    const email = name + '@entry.example.test';
    const result = await request(app).post('/api/auth/register').send({ name, email, password: 'TestOnlyEntry@2026' }).expect(201);
    return { email, auth: { Authorization: 'Bearer ' + result.body.data.token } };
  };
  const learner = await login('placement-learner');
  const admin = await login('placement-teacher');
  await db.user.update({ where: { email: admin.email }, data: { role: 'ADMIN' } });

  await request(app).get('/api/placement').expect(401);
  const spec = (await request(app).get('/api/placement').set(learner.auth).expect(200)).body.data;
  assert.equal(spec.result, null);
  const questions: Question[] = spec.questions;
  assert.equal(questions.length, 24);
  assert.ok(questions.every(q => q.answer === undefined));
  const answers = Object.fromEntries(questions.map((q, i) => [q.id, keyBySection.flat()[i]]));
  assert.deepEqual(scorePlacement(answers), { reading: 'B2', listening: 'B2', readingBelowA1: false, listeningBelowA1: false });
  const gaps = { ...answers };
  for (const q of questions.filter(q => q.skill === 'LISTENING' && q.level === 'A2').slice(0, 2)) {
    gaps[q.id] = (gaps[q.id] + 1) % 3;
  }
  assert.deepEqual(scorePlacement(gaps), { reading: 'B2', listening: 'A1', readingBelowA1: false, listeningBelowA1: false });
  for (const q of questions.filter(q => q.skill === 'LISTENING' && q.level === 'A1').slice(0, 2)) {
    gaps[q.id] = (gaps[q.id] + 1) % 3;
  }
  assert.equal(scorePlacement(gaps)?.listeningBelowA1, true);
  const listening = questions.filter(q => q.skill === 'LISTENING');
  assert.ok(listening.every(q => q.audioUrl && !q.passage));
  for (const url of new Set(listening.map(q => q.audioUrl!))) {
    await request(app).get(url).expect('content-type', /audio\/mpeg/).expect(200);
  }

  const payload = { version: spec.version, answers, writingText: 'I would give classmates more time for lunch because we enjoy talking together.' };
  await request(app).post('/api/placement/submit').set(learner.auth).send({ ...payload, answers: {} }).expect(400);
  await request(app).post('/api/placement/submit').set(learner.auth).send({ ...payload, version: 'obsolete' }).expect(409);
  const [first, repeat] = await Promise.all([1, 2].map(() =>
    request(app).post('/api/placement/submit').set(learner.auth).send(payload).expect(200)));
  assert.deepEqual(first.body.data, repeat.body.data);
  assert.equal(first.body.data.level, 'B2');
  assert.equal(first.body.data.readingBelowA1, false);
  assert.equal(first.body.data.writing.status, 'pending');
  assert.equal(first.body.data.speaking.status, 'missing');
  const writingId = first.body.data.writing.attemptId;
  const writingPath = '/api/admin/writing/' + writingId;
  assert.equal((await request(app).get(writingPath).set(admin.auth).expect(200)).body.data.isPlacement, true);
  const onboarding = { nativeLang: 'vi', preferences: { goal: 'study', ageGroup: '18-24', dailyMinutes: 10, referral: 'school' } };
  const account = await request(app).put('/api/account/onboarding').set(learner.auth).send(onboarding).expect(200);
  assert.equal(account.body.data.level, 'B2');
  await request(app).patch('/api/account/profile').set(learner.auth).send({ level: 'B2', appearance: 'dark' }).expect(200);
  const review = { revision: 0, score: 75, comment: 'Connect your examples.', publish: true };
  await request(app).put(writingPath + '/review').set(admin.auth).send(review).expect(400);
  await request(app).put(writingPath + '/review').set(admin.auth).send({ ...review, placementBand: 'B1', publish: false }).expect(200);
  assert.equal((await request(app).get('/api/placement').set(learner.auth)).body.data.result.writing.level, null);
  await request(app).put(writingPath + '/review').set(admin.auth).send({ ...review, revision: 1, placementBand: 'B1' }).expect(200);
  assert.equal((await request(app).get('/api/auth/me').set(learner.auth)).body.data.level, 'B1');

  const binary = (await readFile('resources/listening/entry-v1-a1.mp3')).toString('base64');
  const upload = async (auth: { Authorization: string }) =>
    (await request(app).post('/api/study/audio').set(auth).send({ mimeType: 'audio/mpeg', data: binary }).expect(201)).body.data.id;
  const otherFile = await upload(admin.auth);
  await request(app).post('/api/placement/speaking').set(learner.auth).send({ audioId: otherFile }).expect(400);
  const audioId = await upload(learner.auth);
  const posted = await request(app).post('/api/placement/speaking').set(learner.auth).send({ audioId }).expect(200);
  const speakingId = posted.body.data.speaking.attemptId;
  const retried = await request(app).post('/api/placement/speaking').set(learner.auth).send({ audioId }).expect(200);
  assert.equal(retried.body.data.speaking.attemptId, speakingId);
  const speakingPath = '/api/admin/speaking/' + speakingId;
  assert.equal((await request(app).get(speakingPath).set(admin.auth).expect(200)).body.data.isPlacement, true);
  await request(app).get(speakingPath + '/audio').set(admin.auth).expect('Content-Type', /audio\/mpeg/).expect(200);
  await request(app).get('/api/admin/writing/' + speakingId).set(admin.auth).expect(404);
  await request(app).post('/api/admin/writing/' + speakingId + '/ai-feedback').set(admin.auth).expect(404);

  // An explicit choice, even to keep the same band, takes precedence over pending teacher grades.
  await request(app).patch('/api/account/profile').set(learner.auth).send({ level: 'B1', confirmLevel: true }).expect(200);
  await request(app).put(speakingPath + '/review').set(admin.auth).send({ ...review, placementBand: 'A2' }).expect(200);
  const result = (await request(app).get('/api/placement').set(learner.auth).expect(200)).body.data.result;
  assert.deepEqual([result.level, result.writing.level, result.speaking.level], ['A2', 'B1', 'A2']);
  assert.equal((await request(app).get('/api/auth/me').set(learner.auth)).body.data.level, 'B1');
  assert.equal((await request(app).get('/api/placement').set(admin.auth)).body.data.result, null);
}
