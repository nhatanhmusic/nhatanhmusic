import Link from 'next/link';
import { SiteFooter, SiteHeader, TrustStrip, UtilityBar } from '@/components/ui/SiteChrome';
import { RichBlock } from '@/lib/richtext';
import { getSettings } from '@/lib/server/public';
import type { PlaceholderPage, SiteSettings } from '@/lib/settings';
import { zaloUrl } from '@/lib/zalo';
import { ZaloButton } from './ZaloButton';

/**
 * Trang giới thiệu ngắn: cộng tác viên, thang tình trạng, bảo hành, bảo mật. Mọi việc
 * đều chốt qua Zalo nên trang chỉ cần nội dung và một nút nhắn tin.
 */
export async function InfoPage({
  page,
  Section,
}: {
  page?: PlaceholderPage;
  /** Khối nội dung đầy đủ bên dưới, ví dụ thang 6 mức tình trạng. */
  Section?: React.ComponentType<{ settings: SiteSettings }>;
}) {
  const settings = await getSettings();
  const { shop_contact: shop, placeholder_pages: pages } = settings;

  const eyebrow = page?.eyebrow ?? '';
  const title = page?.title ?? '';
  const body = page?.body ?? '';
  const zalo = zaloUrl(shop);

  return (
    <>
      <UtilityBar />
      <SiteHeader />
      <TrustStrip />
      <div className="container" style={{ paddingTop: 52, paddingBottom: Section ? 0 : 52 }}>
        <div
          className="card"
          style={{ maxWidth: 680, margin: '0 auto', padding: 40, display: 'flex', flexDirection: 'column', gap: 16 }}
        >
          {eyebrow && <span className="eyebrow">{eyebrow}</span>}
          <h1 style={{ fontSize: 'var(--h1-page)', fontWeight: 700 }}>{title}</h1>
          {body && (
            <RichBlock text={body} style={{ fontSize: 'var(--text-md)', color: 'var(--color-ink-2)' }} />
          )}
          <div
            className="card card-accent"
            style={{ padding: '16px 18px', display: 'flex', flexDirection: 'column', gap: 4 }}
          >
            <b>{pages.contactTitle ?? 'Liên hệ trực tiếp'}</b>
            <span>Hotline &amp; Zalo: {shop.phone}</span>
            <span style={{ color: 'var(--color-muted)', fontSize: 'var(--text-sm)' }}>
              {shop.hours} · {shop.address}
            </span>
          </div>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            {zalo && (
              <ZaloButton
                href={zalo}
                message={`Chào shop, mình muốn hỏi về: ${eyebrow || title}.`}
                className="btn btn-brass"
              >
                Nhắn Zalo cho shop
              </ZaloButton>
            )}
            <Link href="/dan" className="btn btn-alt">
              {pages.backLabel ?? 'Xem đàn đang có'}
            </Link>
          </div>
        </div>
      </div>
      {Section && <Section settings={settings} />}
      <SiteFooter />
    </>
  );
}

/** Trang có nội dung nằm trong khối "Các trang riêng" của /admin/noi-dung, lấy theo slug. */
export async function PolicyPage({ slug, Section }: { slug: string; Section?: React.ComponentType<{ settings: SiteSettings }> }) {
  const { placeholder_pages: pages } = await getSettings();
  return <InfoPage page={pages[slug] as PlaceholderPage | undefined} Section={Section} />;
}

/** Tiêu đề tab trình duyệt, lấy cùng nguồn. */
export async function policyTitle(slug: string): Promise<string | undefined> {
  const { placeholder_pages: pages } = await getSettings();
  return (pages[slug] as PlaceholderPage | undefined)?.title;
}
