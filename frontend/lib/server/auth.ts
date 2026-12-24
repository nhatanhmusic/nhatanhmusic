import bcrypt from 'bcryptjs';
import { SignJWT, jwtVerify } from 'jose';
import type { UserRole } from '@/lib/types';
import { withDb, withTransaction } from './db';
import { ApiError, badRequest, notFound } from './errors';
import { BodyReader } from './validate';

/** Mật khẩu băm BCrypt, cùng định dạng với bản Spring Boot cũ nên tài khoản dùng tiếp được. */

/** 12 giờ: chủ shop nhập liệu cả buổi không bị đá ra giữa chừng. */
const SESSION_SECONDS = 12 * 60 * 60;
const BCRYPT_COST = 10;

interface UserRow {
  id: number;
  email: string;
  full_name: string;
  role: UserRole;
  password_hash: string;
}

export interface Session {
  email: string;
  role: UserRole;
}

function signingKey(): Uint8Array {
  const secret = process.env.JWT_SECRET ?? '';
  if (secret.length < 32) throw new Error('JWT_SECRET phải có ít nhất 32 ký tự. Xem DEPLOY.md.');
  return new TextEncoder().encode(secret);
}

const SELECT_USER = 'select id, email, full_name, role, password_hash from users where lower(email) = lower($1)';

export async function login(body: unknown) {
  const r = new BodyReader(body);
  const email = r.requiredText('email', 'Nhập email.');
  const password = r.secret('password', 'Nhập mật khẩu.');
  if (email && !/^[^\s@]+@[^\s@]+$/.test(email)) r.fail('email', 'Email chưa đúng định dạng.');
  r.done();

  const user = await withDb(async (db) => (await db.query<UserRow>(SELECT_USER, [email])).rows[0]);
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    throw new ApiError(401, 'BAD_CREDENTIALS', 'Email hoặc mật khẩu không đúng.');
  }

  const accessToken = await new SignJWT({ role: user.role })
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(user.email)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_SECONDS}s`)
    .sign(signingKey());
  return { accessToken, expiresIn: SESSION_SECONDS, fullName: user.full_name, role: user.role };
}

/** Kiểm chữ ký token. Đây là lớp chặn thật; middleware.ts chỉ để điều hướng. */
export async function requireSession(request: Request): Promise<Session> {
  const token = request.headers.get('authorization')?.match(/^Bearer (.+)$/)?.[1];
  const key = signingKey();
  if (token) {
    try {
      const { payload } = await jwtVerify(token, key, { algorithms: ['HS256'] });
      if (payload.sub) return { email: payload.sub, role: payload.role as UserRole };
    } catch {
      /* token sai hoặc hết hạn: rơi xuống dưới */
    }
  }
  throw new ApiError(401, 'UNAUTHENTICATED', 'Phiên đăng nhập đã hết hạn. Đăng nhập lại để tiếp tục.');
}

export async function requireStaff(request: Request): Promise<Session> {
  const session = await requireSession(request);
  if (session.role !== 'STAFF' && session.role !== 'ADMIN') {
    throw new ApiError(403, 'FORBIDDEN', 'Tài khoản này không có quyền quản trị.');
  }
  return session;
}

export async function changePassword(session: Session, body: unknown) {
  const r = new BodyReader(body);
  const current = r.secret('currentPassword', 'Nhập mật khẩu hiện tại.');
  const next = r.secret('newPassword', 'Nhập mật khẩu mới.');
  if (next && next.length < 8) r.fail('newPassword', 'Mật khẩu mới phải từ 8 ký tự.');
  // BCrypt chỉ đọc 72 byte đầu; dài hơn thì phần đuôi không có tác dụng.
  if (bcrypt.truncates(next)) r.fail('newPassword', 'Mật khẩu mới dài quá, tối đa 72 ký tự không dấu.');
  r.done();

  return withTransaction(async (db) => {
    const user = (await db.query<UserRow>(`${SELECT_USER} for update`, [session.email])).rows[0];
    if (!user) throw notFound('tài khoản');
    if (!(await bcrypt.compare(current, user.password_hash))) {
      throw badRequest('WRONG_PASSWORD', 'Mật khẩu hiện tại không đúng.');
    }
    if (current === next) throw badRequest('SAME_PASSWORD', 'Mật khẩu mới trùng mật khẩu cũ.');
    await db.query('update users set password_hash = $2, updated_at = now() where id = $1', [
      user.id,
      await bcrypt.hash(next, BCRYPT_COST),
    ]);
    return { email: user.email, fullName: user.full_name, role: user.role };
  });
}
