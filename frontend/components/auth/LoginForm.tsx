'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { IconArrowRight } from '@/components/ui/Icons';
import { ApiRequestError, authApi } from '@/lib/api';
import { STAFF_ROLES, saveSession } from '@/lib/session';
import type { UserRole } from '@/lib/types';

/**
 * Chỉ dành cho chủ shop và nhân viên. Khách xem đàn rồi nhắn Zalo, không có tài khoản.
 */
export function LoginForm({ next, expired }: { next: string | null; expired: boolean }) {
  const router = useRouter();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [shown, setShown] = useState(false);
  const [error, setError] = useState<string | null>(
    expired ? 'Phiên đăng nhập đã hết hạn. Đăng nhập lại để tiếp tục.' : null,
  );
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await authApi.login(email, password);
      const role = res.role as UserRole;
      if (!STAFF_ROLES.includes(role)) {
        setError('Tài khoản này không có quyền vào trang quản trị.');
        setBusy(false);
        return;
      }
      saveSession(res.accessToken, res.expiresIn, res.fullName, role);

      // `next` lấy từ URL nên chỉ nhận đường dẫn trong trang quản trị.
      router.replace(next && /^\/admin(\/|\?|$)/.test(next) ? next : '/admin');
      router.refresh();
    } catch (err) {
      setError(
        err instanceof ApiRequestError
          ? err.message
          : 'Chưa kết nối được máy chủ. Máy chủ có thể đang khởi động lại sau thời gian không dùng — chờ khoảng một phút rồi thử lại.',
      );
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="admin-login-form">
      <div>
        <h1>Khu vực dành cho admin</h1>
        <p>Đăng nhập để đăng đàn và sửa nội dung web.</p>
      </div>

      {error && (
        <div className="notice" role="alert">
          {error}
        </div>
      )}

      <label className="field">
        <span className="field-label">Email</span>
        <input
          className="input"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="username"
          required
        />
      </label>

      <div className="field">
        <label className="field-label" htmlFor="login-password">
          Mật khẩu
        </label>
        <div className="admin-login-password">
          <input
            id="login-password"
            className="input"
            type={shown ? 'text' : 'password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
            autoCapitalize="none"
            spellCheck={false}
            required
          />
          <button type="button" onClick={() => setShown(!shown)} aria-label={shown ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}>
            {shown ? 'Ẩn' : 'Hiện'}
          </button>
        </div>
      </div>

      <button className="btn" type="submit" disabled={busy}>
        {busy ? 'Đang đăng nhập…' : 'Đăng nhập'}
      </button>

      <p className="admin-login-guest">
        Khách xem đàn không cần tài khoản.
        <Link href="/dan">
          Xem đàn <IconArrowRight size={15} />
        </Link>
      </p>
    </form>
  );
}
