import type { Metadata } from 'next';
import { SHOP } from '@/lib/shop';
import '@/styles/globals.css';

export const metadata: Metadata = {
  metadataBase: new URL(SHOP.siteUrl),
  title: {
    default: `${SHOP.name} — Cửa hàng guitar`,
    template: `%s | ${SHOP.shortName}`,
  },
  description:
    'Guitar điện, acoustic, classic và bass mới. Xem ảnh, giá rồi nhắn Zalo cho shop.',
  openGraph: {
    type: 'website',
    locale: 'vi_VN',
    siteName: SHOP.name,
  },
  robots: process.env.NEXT_PUBLIC_NOINDEX === 'true' ? { index: false, follow: false } : undefined,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi">
      <body>{children}</body>
    </html>
  );
}
