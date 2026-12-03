import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { z } from 'zod';

const input = z.tuple([z.string().trim().toLowerCase().email(), z.enum(['ADMIN', 'LEARNER'])])
  .safeParse(process.argv.slice(2));

if (!input.success) {
  console.error('Cách dùng: set-user-role <email> <ADMIN|LEARNER>');
  process.exitCode = 1;
} else {
  const [email, role] = input.data;
  const db = new PrismaClient();
  try {
    const user = await db.user.findUnique({ where: { email }, select: { id: true } });
    if (!user) {
      console.error('Không tìm thấy tài khoản theo email đã nhập.');
      process.exitCode = 1;
    } else {
      const result = await db.user.updateMany({
        where: { id: user.id, role: { not: role } },
        data: { role, tokenVersion: { increment: 1 } },
      });
      console.log(result.count ? `Đã cập nhật quyền ${role}. Hãy đăng nhập lại.` : `Tài khoản đã có quyền ${role}.`);
    }
  } finally {
    await db.$disconnect();
  }
}
