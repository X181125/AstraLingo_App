import type { RequestHandler } from 'express';
import { ApiError } from '../http.js';

export const requireAdmin: RequestHandler = (_req, res, next) => {
  if (res.locals.user.role !== 'ADMIN') throw new ApiError(403, 'Trang này dành cho quản trị viên.');
  next();
};
