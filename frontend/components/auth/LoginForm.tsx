'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { ApiRequestError, authApi } from '@/lib/api';
import { STAFF_ROLES, saveSession } from '@/lib/session';
import type { UserRole } from '@/lib/types';

/**
 * Chỉ dành cho chủ shop và nhân viên. Khách xem đàn rồi nhắn Zalo, không có tài khoản.
 */
export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get('next');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(
    params.get('expired') ? 'Phiên đăng nhập đã hết hạn. Đăng nhập lại để tiếp tục.' : null,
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
    <form
      onSubmit={submit}
      className="card"
      style={{
        padding: 32,
        display: 'flex',
        flexDirection: 'column',
        gap: 18,
        width: 420,
        maxWidth: '100%',
      }}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <span className="eyebrow">Dành cho chủ shop</span>
        <h1 style={{ fontSize: 26, fontWeight: 700 }}>Đăng nhập quản trị</h1>
        <p style={{ fontSize: 'var(--text-base)', color: 'var(--color-muted)' }}>
          Khách mua đàn <b>không cần đăng nhập</b> — chọn đàn rồi bấm nhắn Zalo cho shop.
        </p>
      </div>

      {error && <div className="notice">{error}</div>}

      <label className="field">
        <span className="field-label">Email</span>
        <input
          className="input"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="username"
          placeholder="ban@email.com"
          required
        />
      </label>

      <label className="field">
        <span className="field-label">Mật khẩu</span>
        <input
          className="input"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
          required
        />
      </label>

      <button className="btn" type="submit" disabled={busy}>
        {busy ? 'Đang đăng nhập…' : 'Đăng nhập'}
      </button>

      <Link href="/dan" style={{ fontSize: 'var(--text-base)', fontWeight: 600 }}>
        ← Về xem đàn đang có
      </Link>
    </form>
  );
}
