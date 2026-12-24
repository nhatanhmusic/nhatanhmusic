/**
 * Cập nhật cấu trúc database trên mạng: npm run db:migrate
 *
 * Đọc DATABASE_URL. Có thêm ADMIN_EMAIL và ADMIN_PASSWORD thì tạo tài khoản quản
 * trị nếu chưa có. Chạy lại bao nhiêu lần cũng được.
 */
import { prepareDatabase } from './database.mjs';

const { DATABASE_URL, ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_NAME } = process.env;
if (!DATABASE_URL) {
  console.error('Thiếu DATABASE_URL.');
  process.exit(1);
}

const admin =
  ADMIN_EMAIL && ADMIN_PASSWORD
    ? { email: ADMIN_EMAIL, password: ADMIN_PASSWORD, name: ADMIN_NAME || 'Quản trị Nhật Anh' }
    : undefined;

try {
  const { migrated, adminCreated } = await prepareDatabase(DATABASE_URL, { admin });
  console.log(migrated.length ? `Đã chạy: ${migrated.join(', ')}` : 'Database đã ở bản mới nhất.');
  if (adminCreated) console.log(`Đã tạo tài khoản quản trị ${ADMIN_EMAIL}.`);
} catch (err) {
  console.error(err.message);
  process.exit(1);
}
