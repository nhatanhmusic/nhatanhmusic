import type { Metadata } from 'next';
import { Be_Vietnam_Pro, Source_Serif_4 } from 'next/font/google';
import { SHOP } from '@/lib/shop';
import '@/styles/globals.css';

// Tải lúc build rồi phục vụ từ chính web, khách không phải gọi sang Google.
const display = Source_Serif_4({
  subsets: ['latin', 'vietnamese'],
  axes: ['opsz'],
  display: 'swap',
  variable: '--font-source-serif',
});
const body = Be_Vietnam_Pro({
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600', '700'],
  display: 'swap',
  variable: '--font-be-vietnam',
});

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
    <html lang="vi" className={`${display.variable} ${body.variable}`}>
      <body>{children}</body>
    </html>
  );
}
