import type { ErrorRequestHandler, RequestHandler } from 'express';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { ApiError } from './http.js';

export const notFound: RequestHandler = () => {
  throw new ApiError(404, 'API không tồn tại.');
};

export const handleError: ErrorRequestHandler = (error: unknown, _req, res, next) => {
  if (res.headersSent) return next(error);
  if (error instanceof z.ZodError) return res.status(400).json({ error: { status: 400, message: error.issues[0].message } });
  if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') return res.status(409).json({ error: { status: 409, message: 'Email này đã được đăng ký.' } });
  if (error instanceof SyntaxError && 'body' in error) return res.status(400).json({ error: { status: 400, message: 'Dữ liệu JSON không hợp lệ.' } });
  if (error instanceof Error && 'type' in error && error.type === 'entity.too.large') return res.status(413).json({ error: { status: 413, message: 'Dữ liệu gửi lên quá lớn.' } });
  if (error instanceof ApiError) return res.status(error.status).json({ error: { status: error.status, message: error.message } });
  console.error('API error:', error instanceof Error ? error.name : 'Unknown', error instanceof Prisma.PrismaClientKnownRequestError ? error.code : '');
  res.status(500).json({ error: { status: 500, message: 'Máy chủ đang gặp lỗi. Vui lòng thử lại.' } });
};
