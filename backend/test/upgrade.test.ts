import { test } from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { cp, mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { startPrismaDevServer } from '@prisma/dev';
import { PrismaClient } from '@prisma/client';
import { readJourney } from '../src/progress/journey.js';
import { seed } from '../prisma/seed-data.js';

const deploy = async (url: string, schema = 'prisma/schema.prisma') => {
  await promisify(execFile)(process.execPath, [
    'node_modules/prisma/build/index.js', 'migrate', 'deploy', '--schema', schema,
  ], { env: { ...process.env, DATABASE_URL: url }, windowsHide: true });
};

// V2.0 = 42bbe6b. Its eleven migrations are unchanged. Prisma deploy reads
// the migration directory next to the schema, without touching the checkout.
async function deployV2(url: string) {
  const dir = await mkdtemp(join(tmpdir(), 'astra-v2-'));
  try {
    await cp('prisma/schema.prisma', join(dir, 'schema.prisma'));
    const last = '202611270007_ai_requests';
    const names = (await readdir('prisma/migrations')).filter(n => n <= last || n === 'migration_lock.toml');
    assert.ok(names.includes(last));
    for (const name of names) {
      await cp(join('prisma/migrations', name), join(dir, 'migrations', name), { recursive: true });
    }
    await deploy(url, join(dir, 'schema.prisma'));
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

test('V2.0 scores, media, enrollment and review schedule survive upgrade, repeated seeds and reconnect', async () => {
  const schema = 'upgrade_' + randomBytes(10).toString('hex');
  const local = process.env.TEST_DATABASE_URL ? null : await startPrismaDevServer({
    name: 'astra-upgrade-' + process.pid, port: 15323, databasePort: 15324,
    shadowDatabasePort: 15325, persistenceMode: 'stateless',
  });
  const url = new URL(local?.database.connectionString ?? process.env.TEST_DATABASE_URL!);
  if (!local) url.searchParams.set('schema', schema);
  const db = new PrismaClient({ datasourceUrl: url.href });
  // The embedded server reuses the same PostgreSQL session even across
  // connections. Release session-local statements before starting a new CLI.
  const redeploy = async () => {
    if (local) {
      await db.$executeRaw`SELECT pg_advisory_unlock_all()`;
      await db.$executeRaw`DEALLOCATE ALL`;
    }
    await db.$disconnect();
    await deploy(url.href);
  };
  try {
    await deployV2(url.href);
    // V2 users did not have a role column. Insert only fields present at the time.
    await db.$executeRaw`INSERT INTO "User" (id, email, name, "passwordHash")
      VALUES ('upgrade-user', 'legacy@example.test', 'Learner', 'disabled')`;
    const userId = 'upgrade-user';
    const courseId = 'english-first-steps';
    const lessonId = courseId + '-1';
    await db.category.create({ data: { id: 'all-skills', name: 'Skills', color: '#000000', icon: 'book' } });
    await db.course.create({ data: { id: courseId, title: 'Old course', description: '', level: 'A1',
      minutes: 40, lessonsCount: 4, accent: '', illustration: '', categoryId: 'all-skills' } });
    const lesson = await db.contentItem.create({ data: { id: lessonId, courseId, title: 'Old lesson',
      contentType: 'READING', order: 1, minutes: 10, preview: '' } });
    await db.enrollment.create({ data: { userId, courseId } });
    const attempt = await db.studyAttempt.create({ data: { userId, lessonId, mode: 'ASSESSMENT',
      state: 'COMPLETED', score: 82, response: { answers: [1, 0] } } });
    const word = await db.savedWord.create({ data: { userId, word: 'river', meaning: 'sông' } });
    const exam = await db.examAttempt.create({ data: {
      userId, examId: 'english-grammar', snapshot: { questions: [{ correct: 1 }] },
      answers: [1], correct: 1, submittedAt: new Date(), expiresAt: new Date(Date.now() + 60_000),
    } });
    const deck = await db.deck.create({ data: { ownerId: userId, title: 'Legacy words' } });
    const card = await db.card.create({ data: { deckId: deck.id, front: 'river', back: 'sông' } });
    const nextReview = new Date('2027-02-10T07:15:00Z');
    await db.cardReview.create({ data: { userId, cardId: card.id, box: 2, nextReview } });
    const media = await db.studyMedia.create({ data: { ownerId: userId, mimeType: 'audio/wav', bytes: Buffer.from('RIFF0000WAVEfmt ') } });
    await redeploy();
    await seed(db);
    const counts = () => Promise.all([db.course.count(), db.contentItem.count(), db.category.count()]);
    const once = await counts();
    await redeploy();
    await seed(db);
    assert.deepEqual(await counts(), once);
    assert.equal((await db.user.findUniqueOrThrow({where: {id: userId}})).role, 'LEARNER');
    assert.equal((await db.contentItem.findUniqueOrThrow({where: {id: lessonId}})).publicId, lesson.publicId);
    assert.equal((await db.enrollment.count({where: {userId, courseId}})), 1);
    assert.deepEqual(await db.studyAttempt.findUnique({where: {id: attempt.id}}), attempt);
    assert.deepEqual(await db.savedWord.findUnique({ where: { userId_word: { userId, word: word.word } } }), word);
    assert.deepEqual(await db.examAttempt.findUnique({ where: { id: exam.id } }), exam);
    assert.deepEqual(await db.studyMedia.findUnique({where: {id: media.id}}), media);
    assert.equal((await db.cardReview.findFirstOrThrow({where: {userId, cardId: card.id}})).nextReview.valueOf(), nextReview.valueOf());
    const path = await readJourney(db, userId, 'A1');
    assert.equal(path.milestones[0].lessons[0].status, 'completed');
  } finally {
    try {
      if (!local && /^upgrade_[a-f0-9]{20}$/.test(schema)) {
        await db.$executeRawUnsafe(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`);
      }
    } finally {
      await db.$disconnect();
      await local?.close();
    }
  }
});
