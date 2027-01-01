import type { PrismaClient } from '@prisma/client';
import { hash } from 'bcryptjs';
import { createHmac, randomInt, randomUUID } from 'node:crypto';
import { ApiError } from '../http.js';
import type { SendReset } from './mail.js';

function digest(secret: string, address: string, code: string) {
  return createHmac('sha256', secret).update(`${address}:${code}`).digest('hex');
}

export async function requestPasswordReset(db: PrismaClient, secret: string, sendReset: SendReset, email: string) {
  const user = await db.user.findUnique({ where: { email }, select: { id: true } });
  if (!user) return;
  const code = randomInt(100000, 1000000).toString();
  const codeHash = digest(secret, email, code);
  const createdAt = new Date();
  const expiresAt = new Date(+createdAt + 10 * 60_000);
  const id = randomUUID();
  // One atomic statement claims the resend window across processes without long-lived locks.
  // Explicit UTC matches Prisma's timestamp columns. Allow replacing legacy rows dated far in the future.
  const issued = await db.$queryRaw<{ id: string }[]>`
    INSERT INTO "PasswordReset" ("id", "userId", "codeHash", "expiresAt", "attempts", "createdAt")
    VALUES (${id}, ${user.id}, ${codeHash}, ${expiresAt}::timestamptz AT TIME ZONE 'UTC', 0, ${createdAt}::timestamptz AT TIME ZONE 'UTC')
    ON CONFLICT ("userId") DO UPDATE SET
      "id" = EXCLUDED."id",
      "codeHash" = EXCLUDED."codeHash", "expiresAt" = EXCLUDED."expiresAt",
      "attempts" = 0, "createdAt" = EXCLUDED."createdAt"
    WHERE "PasswordReset"."createdAt" <= EXCLUDED."createdAt" - INTERVAL '60 seconds'
       OR "PasswordReset"."createdAt" > EXCLUDED."createdAt" + INTERVAL '60 seconds'
    RETURNING "id"`;
  if (!issued.length) return;
  try { await sendReset(email, code); }
  catch {
    await db.passwordReset.deleteMany({ where: { id } });
    // Do not expose account existence or SMTP credentials in the response/log.
    console.error('Password reset delivery failed; check SMTP configuration.');
  }
}

type PasswordReset = { email: string; code: string; password: string };

export async function resetPassword(db: PrismaClient, secret: string, input: PasswordReset, startedAt: Date) {
  const user = await db.user.findUnique({ where: { email: input.email }, select: { id: true, reset: true } });
  const reset = user?.reset;
  const invalidCode = new ApiError(400, 'Mã không đúng, đã hết hạn hoặc đã dùng.');
  if (!user || !reset || reset.createdAt > startedAt || reset.expiresAt <= new Date() || reset.attempts >= 5) throw invalidCode;
  const codeHash = digest(secret, input.email, input.code);
  const currentReset = { id: reset.id, createdAt: reset.createdAt, codeHash: reset.codeHash };
  if (codeHash !== reset.codeHash) {
    await db.passwordReset.updateMany({
      where: { ...currentReset, expiresAt: { gt: new Date() }, attempts: { lt: 5 } },
      data: { attempts: { increment: 1 } },
    });
    throw invalidCode;
  }
  const passwordHash = await hash(input.password, 12);
  const claimed = await db.$transaction(async tx => {
    // Atomic consumption: two requests cannot reuse the same code.
    const removed = await tx.passwordReset.deleteMany({ where: { ...currentReset, expiresAt: { gt: new Date() }, attempts: { lt: 5 } } });
    if (!removed.count) return false;
    await tx.user.update({ where: { id: user.id }, data: { passwordHash, tokenVersion: { increment: 1 } } });
    return true;
  });
  if (!claimed) throw invalidCode;
}
