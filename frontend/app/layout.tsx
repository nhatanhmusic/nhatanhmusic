import type { Metadata, Viewport } from 'next';
import { Be_Vietnam_Pro, Bricolage_Grotesque } from 'next/font/google';
import { SHOP } from '@/lib/shop';
import '@/styles/globals.css';
import '@/styles/site.css';
import '@/styles/admin.css';

const display = Bricolage_Grotesque({ subsets: ['latin', 'vietnamese'], variable: '--font-bricolage', display: 'swap' });
const body = Be_Vietnam_Pro({
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-vietnam',
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL(SHOP.siteUrl),
  title: {
    default: `${SHOP.name} — Đàn cũ đúng cây bạn nhận`,
    template: `%s | ${SHOP.shortName}`,
  },
  description:
    'Mỗi cây đàn ở shop được chụp riêng, cân riêng, ghi rõ serial và qua kiểm tra 32 điểm trước khi giao.',
  openGraph: {
    type: 'website',
    locale: 'vi_VN',
    siteName: SHOP.name,
  },
  robots: process.env.NEXT_PUBLIC_NOINDEX === 'true' ? { index: false, follow: false } : undefined,
};

export const viewport: Viewport = { themeColor: '#14281C' };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="vi" className={`${display.variable} ${body.variable}`}>
      <body>{children}</body>
    </html>
  );
}
