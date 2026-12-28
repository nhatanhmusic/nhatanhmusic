import type { Metadata } from 'next';
import { Suspense } from 'react';
import { LoginForm } from '@/components/auth/LoginForm';
import { SHOP } from '@/lib/shop';

export const metadata: Metadata = {
  title: 'Khu vực dành cho admin',
  robots: { index: false },
};

/** Không dùng đầu trang và chân trang của shop, để không ai nhầm đây là trang cho khách. */
export default function LoginPage() {
  return (
    <main className="admin-login">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/assets/logo-round.png" alt={SHOP.name} style={{ width: 88, height: 88 }} />
      <Suspense fallback={<div className="card skeleton" style={{ width: 420, maxWidth: '100%', height: 420 }} />}>
        <LoginForm />
      </Suspense>
    </main>
  );
}
