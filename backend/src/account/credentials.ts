import { Router, type RequestHandler } from 'express';
import { rateLimit } from 'express-rate-limit';
import { compare, hash } from 'bcryptjs';
import { z } from 'zod';
import type { PrismaClient } from '@prisma/client';
import type { Config } from '../config.js';
import { ApiError, ok } from '../http.js';
import { publicUser, startSession } from './account.js';
import type { SendReset } from './mail.js';
import { requestPasswordReset, resetPassword } from './password-reset.js';

const email = z.string().trim().toLowerCase().email('Email chưa đúng định dạng.').max(254);
const password = z.string().min(8, 'Mật khẩu cần ít nhất 8 ký tự.')
  .refine(value => Buffer.byteLength(value, 'utf8') <= 72, 'Mật khẩu quá dài (tối đa 72 byte).');

export function credentials(db: PrismaClient, config: Config, authenticated: RequestHandler, sendReset: SendReset) {
  const router = Router();
  const authLimit = rateLimit({ windowMs: 15 * 60_000, limit: 30, standardHeaders: 'draft-8', legacyHeaders: false,
    message: { error: { status: 429, message: 'Bạn thử quá nhiều lần. Vui lòng thử lại sau 15 phút.' } } });
  const resetLimit = rateLimit({ windowMs: 60 * 60_000, limit: 10, standardHeaders: 'draft-8', legacyHeaders: false,
    message: { error: { status: 429, message: 'Đã đạt giới hạn yêu cầu mã. Vui lòng thử lại sau.' } } });
  router.use(['/register', '/login', '/forgot-password', '/reset-password',
    '/refresh', '/social/start', '/social/complete'], authLimit);
  router.post('/register', async (req, res) => {
    const input = z.object({ name: z.string().trim().min(2, 'Tên cần ít nhất 2 ký tự.').max(60), email, password, supportsRefresh: z.boolean().default(false) }).parse({ ...req.body, name: req.body?.name ?? req.body?.fullName });
    const user = await db.user.create({ data: { name: input.name, email: input.email, passwordHash: await hash(input.password, 12) } });
    const session = await startSession(db, config, user.id, user.tokenVersion, input.supportsRefresh);
    ok(res, { ...session, id: user.id, user: { ...session.user, fullName: user.name } }, 201);
  });
  router.post('/login', async (req, res) => {
    const input = z.object({ email, password: z.string().min(1).refine(value => Buffer.byteLength(value, 'utf8') <= 72, 'Mật khẩu quá dài (tối đa 72 byte).'),
      supportsRefresh: z.boolean().default(false) }).parse(req.body);
    const user = await db.user.findUnique({ where: { email: input.email } });
    // A fixed valid bcrypt hash keeps missing-account comparisons on the same slow path.
    const valid = await compare(input.password, user?.passwordHash ?? '$2b$12$LQv3c1yqBWVHxkd0LHAkCOYwAQJC0vBaIvTUsWEIWRWgvJm6R8jB.');
    if (!user || !valid) throw new ApiError(401, 'Email hoặc mật khẩu chưa chính xác.');
    const session = await startSession(db, config, user.id, user.tokenVersion, input.supportsRefresh);
    ok(res, { ...session, user: { ...session.user, fullName: user.name } });
  });
  router.get('/me', authenticated, async (_req, res) => {
    ok(res, await db.user.findUnique({ where: { id: res.locals.user.id }, select: publicUser }));
  });

  router.post('/forgot-password', resetLimit, async (req, res) => {
    const input = z.object({ email }).parse(req.body);
    await requestPasswordReset(db, config.JWT_SECRET, sendReset, input.email);
    ok(res, { message: 'Nếu email đã đăng ký, mã xác nhận sẽ được gửi. Vui lòng kiểm tra hộp thư.' });
  });
  router.post('/reset-password', async (req, res) => {
    const startedAt = new Date();
    const input = z.object({ email, code: z.string().regex(/^\d{6}$/, 'Mã xác nhận gồm 6 chữ số.'), password }).parse(req.body);
    await resetPassword(db, config.JWT_SECRET, input, startedAt);
    ok(res, { message: 'Đã đổi mật khẩu. Bạn có thể đăng nhập lại.' });
  });
  return router;
}
