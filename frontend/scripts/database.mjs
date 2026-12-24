import { readFile, readdir } from 'node:fs/promises';
import { crc32 } from 'node:zlib';
import bcrypt from 'bcryptjs';
import pg from 'pg';

const DB_DIR = new URL('../db/', import.meta.url);

/**
 * Cùng cách tính với Flyway: CRC32 trên từng dòng, bỏ BOM và ký tự xuống dòng.
 * Database trên mạng do Flyway tạo, giữ đúng định dạng để nhận ra migration nào
 * đã chạy, và để bản Spring Boot cũ vẫn khởi động được nếu phải quay lại.
 */
function checksum(sql) {
  const lines = sql.replace(/^\uFEFF/, '').split(/\r\n|\r|\n/);
  if (lines.at(-1) === '') lines.pop();
  return lines.reduce((crc, line) => crc32(line, crc), 0) | 0;
}

async function readMigrations() {
  const files = await readdir(new URL('migration/', DB_DIR));
  const migrations = await Promise.all(
    files.map(async (script) => {
      const parts = /^V(\d+)__(.+)\.sql$/.exec(script);
      if (!parts) throw new Error(`Tên migration phải dạng V8__ten_ngan.sql: ${script}`);
      const sql = await readFile(new URL(`migration/${script}`, DB_DIR), 'utf8');
      return { version: Number(parts[1]), description: parts[2].replaceAll('_', ' '), script, sql };
    }),
  );
  return migrations.sort((a, b) => a.version - b.version);
}

/** Chạy các migration còn thiếu. Mỗi file một transaction: lỗi thì không để lại nửa chừng. */
async function migrate(db) {
  await db.query(`
    create table if not exists flyway_schema_history (
      installed_rank integer not null constraint flyway_schema_history_pk primary key,
      version varchar(50), description varchar(200) not null, type varchar(20) not null,
      script varchar(1000) not null, checksum integer, installed_by varchar(100) not null,
      installed_on timestamp not null default now(), execution_time integer not null, success boolean not null);
    create index if not exists flyway_schema_history_s_idx on flyway_schema_history (success);`);
  const { rows } = await db.query('select installed_rank, version, checksum, success from flyway_schema_history');
  const applied = new Map(rows.map((r) => [Number(r.version), r]));
  let rank = Math.max(0, ...rows.map((r) => r.installed_rank));

  const migrations = await readMigrations();
  for (const m of migrations) {
    const done = applied.get(m.version);
    if (done && (!done.success || done.checksum !== checksum(m.sql))) {
      throw new Error(`${m.script} đã chạy trên database này nhưng nội dung file khác lúc đó. Viết migration mới, đừng sửa file cũ.`);
    }
  }

  const pending = migrations.filter((m) => !applied.has(m.version));
  for (const m of pending) {
    const started = Date.now();
    await db.query('begin');
    try {
      await db.query(m.sql);
      await db.query(
        `insert into flyway_schema_history
           (installed_rank, version, description, type, script, checksum, installed_by, execution_time, success)
         values ($1, $2, $3, 'SQL', $4, $5, current_user, $6, true)`,
        [++rank, String(m.version), m.description, m.script, checksum(m.sql), Date.now() - started],
      );
      await db.query('commit');
    } catch (err) {
      await db.query('rollback');
      throw new Error(`${m.script} lỗi, đã hủy phần đang chạy: ${err.message}`, { cause: err });
    }
  }
  return pending.map((m) => m.script);
}

/** Tạo tài khoản quản trị nếu email này chưa có. Không bao giờ đổi mật khẩu đang dùng. */
async function ensureAdmin(db, { email, password, name }) {
  const { rows } = await db.query('select 1 from users where lower(email) = lower($1)', [email]);
  if (rows.length > 0) return false;
  await db.query(`insert into users (email, password_hash, full_name, role) values ($1, $2, $3, 'ADMIN')`, [
    email,
    await bcrypt.hash(password, 10),
    name,
  ]);
  return true;
}

/** 14 cây đàn mẫu, chỉ dùng ở máy và chỉ khi kho còn trống. */
async function seedDemo(db) {
  const { rows } = await db.query('select 1 from items limit 1');
  if (rows.length > 0) return false;
  await db.query(await readFile(new URL('demo/demo_catalog.sql', DB_DIR), 'utf8'));
  return true;
}

export async function prepareDatabase(connectionString, { admin, demo = false } = {}) {
  // Khóa bên dưới cần một phiên riêng, nên bỏ qua bộ gom kết nối (-pooler) của Neon.
  const db = new pg.Client({
    connectionString: connectionString.replace('-pooler.', '.'),
    connectionTimeoutMillis: 15_000,
  });
  await db.connect();
  try {
    await db.query("select pg_advisory_lock(hashtext('nhatanh-migrate'))");
    const migrated = await migrate(db);
    const adminCreated = admin ? await ensureAdmin(db, admin) : false;
    const demoLoaded = demo ? await seedDemo(db) : false;
    return { migrated, adminCreated, demoLoaded };
  } finally {
    await db.end();
  }
}
