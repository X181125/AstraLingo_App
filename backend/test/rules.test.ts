import { test } from 'node:test';
import assert from 'node:assert/strict';
import { selectExam, scoreSnapshot, type Exam } from '../src/exams/source.js';
import { authored, gradeAssessment, parseAnswers } from '../src/study/grading.js';
import { schedule } from '../src/vocabulary/review.js';
import { searchWords } from '../src/vocabulary/dictionary.js';
import { aiCapabilities } from '../src/services/generation.js';
import { readConfig } from '../src/config.js';

test('a card in box 1 uses the same UTC instant for all four rating intervals', () => {
  const now = new Date('2026-12-31T23:59:59Z');
  for (const [answer, days] of [['again', 0], ['hard', 1], ['good', 4], ['easy', 12]] as const) {
    const next = schedule(1, answer, now);
    assert.equal(next.reviewedAt, now);
    assert.equal(next.nextReview.getTime(), now.getTime() + days * 86_400_000);
  }
});

test('empty Explorer is populated and exact matches occur only on page one', () => {
  assert.equal(searchWords('', 1, 5).result.length, 5);
  const first = searchWords(' Garden ', 1, 1);
  const second = searchWords('garden', 2, 1);
  assert.equal(first.result[0].word, 'garden');
  assert.ok(first.total > 1);
  assert.equal(second.total, first.total);
  assert.notEqual(second.result[0].word, 'garden');
});

test('Reading and Listening use stable question IDs, text normalization and the frozen answer key', () => {
  const snapshot = [
    authored.parse({ id: 17, questionType: 'MCQ', questionText: 'A?',
      options: [{ id: 10, optionText: 'A', isCorrect: true }, { id: 12, optionText: 'B', isCorrect: false }] }),
    authored.parse({ id: 7, questionType: 'SHORT', questionText: 'Where?', answerText: 'New York' }),
  ];
  const choices = parseAnswers(snapshot, [{ questionId: 7, answerText: ' NEW   york ' }, { questionId: 17, optionId: 10 }]);
  assert.equal(gradeAssessment(snapshot, choices).score, 100);
  assert.equal(gradeAssessment(snapshot, parseAnswers(snapshot, {17: '10'})).score, 50);
  assert.throws(() => parseAnswers(snapshot, [...choices, choices[0]]), { status: 400 });
  assert.throws(() => parseAnswers(snapshot, {17: 99}), { status: 400 });
});

test('Mini Quiz prefers live content, falls back only to the same topic and reports missing sources', async () => {
  const id = 'english-grammar';
  const offline = async (): Promise<Exam> => { throw new Error('fixture timeout'); };
  const saved = await selectExam(id, offline);
  assert.equal(saved.id, id);
  assert.equal(saved.savedSet, true);
  assert.ok(saved.questions.length > 0);
  const live = await selectExam(id, async () => ({ ...saved, savedSet: false }));
  assert.equal(live.savedSet, false);
  const answers = live.questions.map(q => q.correct);
  assert.equal(scoreSnapshot(live, answers), answers.length);
  assert.equal(scoreSnapshot(live, []), 0);
  await assert.rejects(selectExam(id, offline, [{ ...saved, id: 'wrong-topic' }]), { status: 503 });
  await assert.rejects(selectExam('unknown', offline), { status: 404 });
});

test('AI reports the actual provider and treats blank credentials as unavailable', () => {
  const cfg = readConfig({ JWT_SECRET: 'x'.repeat(48), DATABASE_URL: 'test' });
  assert.equal(aiCapabilities(cfg).available, false);
  const both = { ...cfg, OPENAI_API_KEY: 'fixture', GEMINI_API_KEY: 'fallback' };
  assert.equal(aiCapabilities(both).provider, 'openai');
  assert.equal(aiCapabilities({ ...both, OPENAI_API_KEY: '  ' }).provider, 'gemini');
  assert.throws(() => readConfig({ ...cfg, MAIL_MODE: 'smtp' }), /SMTP_HOST/);
});
