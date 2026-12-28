import 'dotenv/config';
import { startPrismaDevServer } from '@prisma/dev';
import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { PrismaClient } from '@prisma/client';
import { createApp } from '../src/app.js';
import { readConfig } from '../src/config.js';
import { createMailer } from '../src/account/mail.js';
import { seed } from '../prisma/seed-data.js';

if (process.env.NODE_ENV === 'production') throw new Error('dev:local is only for local development.');
console.info('Khởi động PostgreSQL local (lần đầu có thể mất khoảng một phút)...');
const basePort = Number(process.env.LOCAL_DB_PORT || 15213);
if (!Number.isInteger(basePort) || basePort < 1024 || basePort > 65533) throw new Error('LOCAL_DB_PORT must be between 1024 and 65533.');
const local = await startPrismaDevServer({ name: 'astralingo-nt118', port: basePort, databasePort: basePort + 1, shadowDatabasePort: basePort + 2, persistenceMode: 'stateful' });
// The embedded database shares a single session. Serialize concurrent screen requests here, not in production.
const localUrl = new URL(local.database.connectionString);
localUrl.searchParams.set('connection_limit', '1');
process.env.DATABASE_URL = localUrl.toString();
process.env.JWT_SECRET ||= randomBytes(48).toString('hex');
const db = new PrismaClient();
try {
  await new Promise<void>((resolve, reject) => {
    const child = spawn(process.execPath, ['node_modules/prisma/build/index.js', 'migrate', 'deploy'], { stdio: 'inherit', env: process.env, windowsHide: true });
    child.on('error', reject); child.on('exit', code => code === 0 ? resolve() : reject(new Error(`Migration failed (${code})`)));
  });
  await seed(db, true);
  const config = readConfig();
  const http = createApp(db, config, createMailer(config)).listen(config.PORT, '0.0.0.0', () => {
    console.info(`\nAstraLingo sẵn sàng: http://localhost:${config.PORT}/api/health`);
    console.info('Tài khoản mẫu: demo@astralingo.app / Astra@12345');
    console.info('Mã quên mật khẩu: xem backend/.local/mailbox.jsonl hoặc terminal này.\n');
  });
  let stopping = false;
  const stop = () => {
    if (stopping) return; stopping = true;
    http.close(async () => { await db.$disconnect(); await local.close(); process.exit(0); });
  };
  http.on('error', async error => { console.error(error.message); await db.$disconnect(); await local.close(); process.exit(1); });
  process.once('SIGINT', stop); process.once('SIGTERM', stop);
} catch (error) { await db.$disconnect(); await local.close(); throw error; }
