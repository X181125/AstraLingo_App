import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import type { PrismaClient } from '@prisma/client';
import type { Config } from './config.js';
import type { SendReset } from './account/mail.js';
import { mountRoutes } from './routes.js';
import { handleError, notFound } from './errors.js';

export function createApp(db: PrismaClient, config: Config, sendReset: SendReset) {
  const app = express();
  app.disable('x-powered-by');
  // Enable only with the single trusted Nginx hop; Compose does not publish API ports.
  if (config.TRUST_PROXY_HOPS) app.set('trust proxy', config.TRUST_PROXY_HOPS);
  app.use(helmet());
  // Authenticated API responses must never be cached by browsers or shared proxies.
  app.use('/api', (_req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
  const origins = config.CORS_ORIGINS.split(',').map(s => s.trim());
  app.use(cors({ origin(origin, cb) {
    const local = config.NODE_ENV !== 'production' && /^http:\/\/(localhost|127\.0\.0\.1|10\.[\d.]+|192\.168\.[\d.]+|172\.(1[6-9]|2\d|3[01])\.[\d.]+):\d+$/.test(origin ?? '');
    cb(null, !origin || origins.includes(origin) || local);
  } }));

  mountRoutes(app, db, config, sendReset);
  app.use(notFound);
  app.use(handleError);
  return app;
}
