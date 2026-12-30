import type { Metadata } from 'next';
import { LoginForm } from '@/components/auth/LoginForm';
import { SHOP } from '@/lib/shop';

export const metadata: Metadata = {
  title: 'Khu vực dành cho admin',
  robots: { index: false },
};

type Props = { searchParams: Promise<{ next?: string | string[]; expired?: string | string[] }> };

/** Không dùng đầu trang và chân trang của shop, để không ai nhầm đây là trang cho khách. */
export default async function LoginPage({ searchParams }: Props) {
  const { next, expired } = await searchParams;

  return (
    <main className="admin-login">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className="admin-login-photo" src="/assets/dang-nhap.webp" alt="" width={1400} height={1400} fetchPriority="high" />
      <div className="admin-login-side">
        <div className="admin-login-box">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="admin-login-logo" src="/assets/logo-chu.png" alt={SHOP.name} width={600} height={203} />
          <LoginForm next={typeof next === 'string' ? next : null} expired={Boolean(expired)} />
        </div>
      </div>
    </main>
  );
}
