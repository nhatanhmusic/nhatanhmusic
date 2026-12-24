import { Client, types } from 'pg';

/**
 * Kết nối Postgres (Neon khi lên mạng, Postgres nhúng khi chạy ở máy).
 *
 * Mỗi việc mở một kết nối rồi đóng, KHÔNG giữ pool dùng chung: trên Cloudflare
 * Workers, kết nối mở trong request này không dùng được ở request khác.
 */

// Tiền là BIGINT. `pg` mặc định trả về chuỗi; số tiền đồng luôn nằm trong khoảng
// số nguyên an toàn của JavaScript nên đổi thẳng sang number.
types.setTypeParser(20, (value) => Number(value));

export type Db = Pick<Client, 'query'>;

export async function withDb<T>(work: (db: Db) => Promise<T>): Promise<T> {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('Thiếu biến môi trường DATABASE_URL. Xem DEPLOY.md, hoặc chạy "npm run db" nếu đang ở máy.');
  }

  const client = new Client({ connectionString, connectionTimeoutMillis: 10_000 });
  // Không có listener này thì mất kết nối lúc đang rảnh sẽ làm sập cả tiến trình.
  client.on('error', () => {});
  await client.connect();
  try {
    return await work(client);
  } finally {
    await client.end().catch(() => {});
  }
}

/** Như withDb, nhưng mọi lệnh cùng thành công hoặc cùng bị hủy. */
export function withTransaction<T>(work: (db: Db) => Promise<T>): Promise<T> {
  return withDb(async (db) => {
    await db.query('BEGIN');
    try {
      const result = await work(db);
      await db.query('COMMIT');
      return result;
    } catch (err) {
      await db.query('ROLLBACK').catch(() => {});
      throw err;
    }
  });
}
