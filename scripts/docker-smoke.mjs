// Run against the Compose test stack. Creates a clearly named test account; does not delete data.
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { spawnSync } from 'node:child_process';
const base = process.env.TEST_BASE_URL || 'http://localhost:8080';
async function call(path, { method = 'GET', body, token } = {}) {
  const response = await fetch(`${base}/api${path}`, { method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(10000) });
  const data = await response.json();
  assert.ok(response.ok, `${path}: ${response.status} ${JSON.stringify(data)}`);
  return data.data;
}
async function ready() {
  const deadline = Date.now() + 60_000;
  while (Date.now() < deadline) {
    try { await call('/health'); return; } catch {}
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
  throw new Error('Stack is not ready after 60 seconds. Check docker compose logs.');
}
await ready();
for (const path of ['/login', '/register', '/forgot-password', '/home', '/course/english-first-steps']) {
  const r = await fetch(base + path);
  assert.equal(r.status, 200); assert.match(r.headers.get('content-type') || '', /text\/html/);
}
const missingDownload = await fetch(`${base}/downloads/not-a-release.apk`);
assert.equal(missingDownload.status, 404, 'Missing downloads must bypass the Expo SPA fallback');
const email = `docker-smoke-${Date.now()}@example.test`, password = randomBytes(16).toString('hex');
const session = await call('/auth/register', { method: 'POST', body: { name: 'Docker smoke test', email, password } });
const filtered = await call('/courses?category=reading&level=A2'); assert.equal(filtered.total, 1);
await call('/courses/english-first-steps/enroll', { method: 'POST', token: session.token });
assert.equal((await call('/me/enrollments', { token: session.token })).length, 1);
if (process.argv.includes('--restart')) {
  const token = session.token;
  const post = (path, body) => call(path, { method: 'POST', body, token });
  const reading = '/study/lessons/english-first-steps-1';
  const speaking = '/study/lessons/english-first-steps-3';
  const lesson = await call(reading, { token });
  assert.ok(lesson.questions.length > 0);
  const result = await post(reading + '/assessment', { answers: lesson.questions.map(() => 0) });
  const deck = await post('/learn/decks', { title: 'Restart fixture' });
  const deckPath = '/learn/decks/' + deck.id;
  await post(deckPath + '/cards', { cards: [{ front: 'garden', back: 'khu vườn' }] });
  const card = (await call(deckPath, { token })).cards[0];
  const review = await post('/learn/cards/' + card.id + '/review', { answer: 'good' });
  const recording = { mimeType: 'audio/wav', data: Buffer.from('RIFF0000WAVEfmt ').toString('base64') };
  const audio = await post('/study/audio', recording);
  const submission = await post(speaking + '/submission', { audioId: audio.id, submit: true });
  console.log('Restarting only this Compose project to check persistence...');
  const restart = spawnSync('docker', ['compose', 'restart', 'postgres', 'backend', 'frontend'], { stdio: 'inherit', windowsHide: true });
  if (restart.error) throw restart.error;
  assert.equal(restart.status, 0);
  await ready();
  const loggedIn = await call('/auth/login', { method: 'POST', body: { email, password } });
  assert.equal(loggedIn.user.id, session.user.id);
  assert.equal((await call('/me/enrollments', { token: loggedIn.token })).length, 1);
  assert.equal((await call('/auth/me', { token: session.token })).id, session.user.id);
  const auth = { token: loggedIn.token };
  const history = await call(reading + '/attempts', auth);
  assert.equal(history.find(row => row.id === result.id)?.score, result.score);
  const restored = await call(deckPath, auth);
  assert.equal(restored.cards.find(row => row.id === card.id)?.reviews[0]?.nextReview, review.nextReview);
  const attempts = await call(speaking + '/attempts', auth);
  assert.equal(attempts.find(row => row.id === submission.id)?.response.audioId, audio.id);
  const saved = await call('/study/audio/' + audio.id, auth);
  if (audio.provider === 'database') assert.equal(saved.data, recording.data);
  else assert.ok(saved.url);
  if (process.env.TEST_TEACHER_EMAIL && process.env.TEST_TEACHER_PASSWORD) {
    const teacher = await call('/auth/login', { method: 'POST', body: {
      email: process.env.TEST_TEACHER_EMAIL, password: process.env.TEST_TEACHER_PASSWORD,
    } });
    const response = await fetch(base + '/api/admin/speaking/' + submission.id + '/audio', {
      headers: { Authorization: 'Bearer ' + teacher.token }, signal: AbortSignal.timeout(10000),
    });
    assert.equal(response.status, 200);
    assert.equal(Buffer.from(await response.arrayBuffer()).toString('base64'), recording.data);
    console.log('PASS: teacher received the same submitted audio after restart.');
  } else console.log('SKIP: teacher playback requires an isolated teacher fixture.');
  console.log('PASS: account, enrollment, JWT, score, card due date and recording survived restart.');
}
console.log('PASS: SPA routes, API proxy, registration, filters and enrollment.');
console.log(`Test account retained for inspection: ${email}`);
