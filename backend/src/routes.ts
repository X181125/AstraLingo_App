import { courseDiscovery } from './courses/course-discovery.js';
import { placementRoutes } from './progress/placement.js';
import { journeyRoutes } from './progress/journey.js';
import { openApiDocument } from './openapi.js';
import { questionBank } from './study/question-bank.js';
import { speechReviewRoutes } from './study/speech-review.js';
import { recordingRoutes } from './study/recordings.js';
import { passageWordRoutes } from './study/passage-words.js';
import { passageRoutes } from './study/passage.js';
import { tutorRoutes } from './study/tutor.js';
import { assessmentRoutes } from './study/assessments.js';
import { submissionRoutes } from './study/submissions.js';
import { catalogRoutes } from './courses/catalog.js';
import { flashcardRoutes } from './vocabulary/flashcards.js';
import { dictionaryRouter } from "./vocabulary/dictionary.js";
import { examRoutes } from "./exams/exams.js";
import express, { type Express } from 'express';
import { rateLimit } from 'express-rate-limit';
import type { PrismaClient } from '@prisma/client';
import type { Config } from './config.js';
import type { SendReset } from './account/mail.js';
import { ok } from './http.js';
import { accountRouter, sessionRouter } from './account/account.js';
import { credentials } from './account/credentials.js';
import { authenticate } from './account/authenticated.js';
import { enrollmentRoutes } from './courses/enrollment.js';
import { studyRouter } from './study/study.js';
import { vocabularyRouter } from './vocabulary/vocabulary.js';
import { adminReviews, learnerReviewResults } from './admin/writing-reviews.js';
import { adminLearners, adminSpeaking } from './admin/admin-learners.js';

export function mountRoutes(app: Express, db: PrismaClient, config: Config, sendReset: SendReset) {
  const authenticated = authenticate(db, config);
  // Large bodies require authentication before parsing. Keep these ahead of the default 32KB limit.
  const mediaLimit = rateLimit({ windowMs: 60_000, limit: 12, standardHeaders: 'draft-8', legacyHeaders: false,
    message: { error: { status: 429, message: 'Vui lòng chờ trước khi tải tệp hoặc gọi AI tiếp.' } } });
  app.post(['/api/study/audio', '/api/learn/ai'], mediaLimit, authenticated, express.json({ limit: '6mb' }));
  app.post('/api/study/attempts/:id/feedback', mediaLimit);
  app.post('/api/study/lessons', authenticated, express.json({ limit: '128kb' }));
  app.post('/api/study/lessons/:id/submission', authenticated, express.json({ limit: '96kb' }));
  app.post('/api/learn/decks/:id/cards', authenticated, express.json({ limit: '192kb' }));
  app.put('/api/study/lessons/:id', authenticated, express.json({ limit: '128kb' }));
  app.post('/api/ai/visual-vocabulary', authenticated, express.json({limit:'6mb'}));
  app.post('/api/writing-prompts/:id/ai/draft/:task', authenticated, express.json({ limit: '96kb' }));
  app.use('/api/admin/writing', adminReviews(db, config, authenticated, mediaLimit, 'WRITING'));
  app.use('/api/admin/learners', adminLearners(db, authenticated));
  app.use('/api/admin/speaking', adminReviews(db, config, authenticated, mediaLimit, 'SPEAKING'));
  app.use('/api/admin/speaking', adminSpeaking(db, config, authenticated, mediaLimit));
  app.use(express.json({ limit: '32kb' }));
  app.get('/api/openapi.json', (_req, res) => res.json(openApiDocument));
  app.use('/api/auth', credentials(db, config, authenticated, sendReset));
  app.use('/api', courseDiscovery(db, authenticated));
  app.use('/api/placement', placementRoutes(db, authenticated));
  app.use('/api', journeyRoutes(db, authenticated));
  app.use('/api', tutorRoutes(db, config, authenticated, mediaLimit));
  app.use('/api/writing/results', learnerReviewResults(db, authenticated, 'WRITING'));
  app.use('/api/speaking/results', learnerReviewResults(db, authenticated, 'SPEAKING'));
  app.use('/api/media/listening', express.static('resources/listening', {
    index: false,
    dotfiles: 'deny',
    setHeaders: (res) => res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin'),
  }));
  app.use('/api', recordingRoutes(db, config, authenticated, mediaLimit));
  app.use('/api', passageWordRoutes(db, authenticated));
  app.use('/api', questionBank(db, config, authenticated, mediaLimit));
  app.use('/api', speechReviewRoutes(db, config, authenticated, mediaLimit));
  app.use('/api', passageRoutes(db, authenticated));
  app.use('/api', assessmentRoutes(db, config, authenticated, mediaLimit));
  app.use('/api', submissionRoutes(db, config, authenticated, mediaLimit));
  app.use('/api', catalogRoutes(db, authenticated));
  app.use('/api', flashcardRoutes(db, authenticated));
  app.use('/api/words', dictionaryRouter(authenticated));
  app.use('/api/exams', examRoutes(db, authenticated));
  app.get('/api/health', async (_req, res) => {
    await db.$queryRaw`SELECT 1`;
    ok(res, { status: 'ok', app: 'AstraLingo', database: 'connected' });
  });
  app.use('/api', enrollmentRoutes(db, authenticated));
  app.use('/api/auth', sessionRouter(db, config));
  app.use('/api/account', accountRouter(db, config, authenticated));
  app.use('/api/study', studyRouter(db, config, authenticated));
  app.use('/api/learn', vocabularyRouter(db, config, authenticated));
}
