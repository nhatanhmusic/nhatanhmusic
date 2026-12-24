/**
 * Chạy web ở máy bằng một lệnh: npm run dev
 *
 * Tự bật một Postgres thật (không cần Docker hay cài gì), tạo bảng, nạp 14 cây đàn
 * mẫu rồi mở web. Đặt DATABASE_URL trong .env.local nếu muốn dùng database khác.
 */
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';
import EmbeddedPostgres from 'embedded-postgres';
import pg from 'pg';
import { prepareDatabase } from './database.mjs';

if (existsSync('.env.local')) process.loadEnvFile('.env.local');

const WEB_PORT = process.env.PORT || '3000';
const LOCAL_ADMIN = { email: 'admin@nhatanh.vn', password: 'admin123', name: 'Quản trị Nhật Anh' };
let postgres;

/** Lần trước bị tắt ngang thì Postgres có thể còn chạy: đúng thư mục của mình thì dùng tiếp. */
async function isRunning(url, databaseDir) {
  const db = new pg.Client({ connectionString: url, connectionTimeoutMillis: 3000 });
  try {
    await db.connect();
    const { rows } = await db.query('show data_directory');
    return path.resolve(rows[0].data_directory).toLowerCase() === path.resolve(databaseDir).toLowerCase();
  } catch {
    return false;
  } finally {
    await db.end().catch(() => {});
  }
}

async function launch(databaseDir, port) {
  const lines = [];
  postgres = new EmbeddedPostgres({
    databaseDir,
    port,
    user: 'postgres',
    password: 'postgres',
    persistent: true,
    initdbFlags: ['--encoding=UTF8'],
    onLog: (line) => lines.push(String(line)),
    onError: (line) => lines.push(String(line)),
  });
  try {
    if (!existsSync(path.join(databaseDir, 'PG_VERSION'))) await postgres.initialise();
    await postgres.start();
  } catch (err) {
    console.error(lines.join('').slice(-1500) || err);
    console.error(
      `\nKhông bật được database ở ${databaseDir} (cổng ${port}). Nếu cổng này đang bị chương trình khác dùng ` +
        'thì tắt nó, hoặc đặt LOCAL_DB_PORT sang số khác trong .env.local.',
    );
    process.exit(1);
  }
}

/** Dữ liệu nằm trong thư mục người dùng: Postgres không chạy được nếu đường dẫn có dấu tiếng Việt. */
async function startLocalDatabase() {
  const port = Number(process.env.LOCAL_DB_PORT || 5433);
  const databaseDir = process.env.LOCAL_DB_DIR || path.join(homedir(), '.nhatanh', 'localdb');
  const url = `postgres://postgres:postgres@localhost:${port}/postgres`;
  mkdirSync(path.dirname(databaseDir), { recursive: true });
  if (!(await isRunning(url, databaseDir))) await launch(databaseDir, port);

  const { migrated, demoLoaded } = await prepareDatabase(url, { admin: LOCAL_ADMIN, demo: true });
  if (migrated.length) console.log(`Đã cập nhật database: ${migrated.join(', ')}`);
  if (demoLoaded) console.log('Đã nạp đàn mẫu (chỉ có ở máy).');
  console.log(`Quản trị: http://localhost:${WEB_PORT}/admin (tài khoản lần đầu: ${LOCAL_ADMIN.email} / ${LOCAL_ADMIN.password})`);
  return url;
}

process.env.DATABASE_URL ||= await startLocalDatabase();
process.env.JWT_SECRET ||= 'chi-dung-khi-chay-o-may-khong-dung-tren-mang';

const next = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'dev', '-p', WEB_PORT], { stdio: 'inherit' });
// Ctrl+C tới cả hai tiến trình; chờ Next tắt rồi mới tắt database.
process.on('SIGINT', () => {});
process.on('SIGTERM', () => next.kill());
next.on('exit', async (code) => {
  await postgres?.stop();
  process.exit(code ?? 0);
});
