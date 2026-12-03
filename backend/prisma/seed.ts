import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { seed } from './seed-data.js';
const db = new PrismaClient();
try { await seed(db, process.env.SEED_DEMO === 'true' && process.env.NODE_ENV !== 'production'); console.info('Đã nạp danh mục, khóa học và các mốc luyện tập theo trình độ.'); }
finally { await db.$disconnect(); }
