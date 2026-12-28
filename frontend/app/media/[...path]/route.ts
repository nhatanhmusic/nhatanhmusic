import { guitarSvg } from '@/lib/guitar-art';

/**
 * Ô CHỜ ẢNH: cây đàn nào chưa có ảnh thì hiện hình vẽ này, ghi rõ là chưa có ảnh.
 * Khi chạy trên máy lập trình (chưa nối R2), mọi ảnh sản phẩm cũng trỏ về đây.
 */

const COLORS = ['#2F6245', '#B23424', '#33518A', '#F4BE3F', '#1B1D1C', '#7FB3A6'];

export async function GET(_req: Request, ctx: { params: Promise<{ path: string[] }> }) {
  const { path } = await ctx.params;
  const seed = [...path.slice(0, -1).join('/')].reduce((n, ch) => (n * 31 + ch.charCodeAt(0)) % 9973, 7);
  const body = COLORS[seed % COLORS.length];

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1000" viewBox="0 0 1000 1000">
  <rect width="1000" height="1000" fill="#DDE4DA"/>
  <g transform="translate(490 480) rotate(-52) scale(.66) translate(-800 -280)">${guitarSvg({
    body,
    guard: '#F4F6F2',
    neck: '#E9C98C',
    metal: '#C3CCC4',
    dark: '#1B241E',
  })}</g>
  <text x="960" y="945" text-anchor="end" font-family="system-ui,sans-serif" font-size="34" font-weight="600" fill="#55625A">Chưa có ảnh thật</text>
</svg>`;

  return new Response(svg, {
    headers: {
      'Content-Type': 'image/svg+xml; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
}
