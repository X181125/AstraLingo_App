import type { RequestHandler } from 'express';
import jwt from 'jsonwebtoken';
import type { PrismaClient } from '@prisma/client';
import type { Config } from '../config.js';
import { ApiError } from '../http.js';

export function authenticate(db: PrismaClient, config: Config): RequestHandler {
  return async (req, res, next) => {
    if (res.locals.user) return next();
    const bearer = req.headers.authorization;
    if (!bearer?.startsWith('Bearer ')) throw new ApiError(401, 'Vui lòng đăng nhập để tiếp tục.');
    let payload: jwt.JwtPayload;
    try {
      const parsed = jwt.verify(bearer.slice(7), config.JWT_SECRET, { algorithms: ['HS256'], issuer: 'astralingo', audience: 'astralingo-app' });
      if (typeof parsed === 'string' || !parsed.sub) throw new Error();
      payload = parsed;
    } catch { throw new ApiError(401, 'Phiên đăng nhập hết hạn. Vui lòng đăng nhập lại.'); }
    const user = await db.user.findUnique({ where: { id: payload.sub! } });
    if (!user || user.tokenVersion !== payload.ver) throw new ApiError(401, 'Phiên đăng nhập không còn hiệu lực.');
    res.locals.user = user;
    next();
  };
}
