'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { clearSession, useSession } from '@/lib/session';

const NAV = [
  { href: '/admin', label: 'Tổng quan', exact: true },
  { href: '/admin/dan', label: 'Kho đàn & gear' },
  { href: '/admin/danh-muc', label: 'Hãng & danh mục' },
  { href: '/admin/noi-dung', label: 'Nội dung web' },
  { href: '/admin/tai-khoan', label: 'Đổi mật khẩu' },
];

export function AdminShell({
  title,
  subtitle,
  actions,
  children,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const session = useSession();

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <div className="admin-brand">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/assets/logo-sm.png" alt="" />
          <span>
            <b>Nhật Anh</b>
            Khu vực admin
          </span>
        </div>

        <nav className="admin-nav" aria-label="Quản trị">
          {NAV.map((item) => {
            const active = item.exact ? pathname === item.href : `${pathname}/`.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`admin-navlink${active ? ' admin-navlink-active' : ''}`}
                aria-current={active ? 'page' : undefined}
              >
                {item.label}
              </Link>
            );
          })}
          <Link href="/" className="admin-navlink">
            Xem trang khách
          </Link>
        </nav>

        <div className="admin-account">
          <span>{session.fullName ?? 'Quản trị viên'}</span>
          <button
            type="button"
            onClick={() => {
              clearSession();
              router.replace('/');
            }}
          >
            Đăng xuất
          </button>
        </div>
      </aside>

      <main className="admin-main">
        <div className="admin-topbar">
          <div>
            <h1>{title}</h1>
            {subtitle && <span className="field-hint">{subtitle}</span>}
          </div>
          <div>{actions}</div>
        </div>
        {children}
      </main>
    </div>
  );
}
