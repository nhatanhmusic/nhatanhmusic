import Link from 'next/link';
import { SiteFrame } from '@/components/ui/SiteChrome';
import { RichBlock } from '@/lib/richtext';
import { getSettings } from '@/lib/server/public';
import type { PlaceholderPage, SiteSettings } from '@/lib/settings';
import { zaloUrl } from '@/lib/zalo';
import { ZaloButton } from '@/components/ui/ZaloButton';

/**
 * Trang của từng mục: dịch vụ, khóa học, chính sách… Mọi việc đặt lịch, đăng ký
 * đều chốt qua Zalo nên trang chỉ cần nội dung và một nút nhắn tin.
 * Nội dung lấy theo slug từ khối "Các trang tạm" trong /admin/noi-dung.
 */
export async function InfoPage({
  slug,
  Section,
}: {
  slug: string;
  /** Bảng giá, các bước… hiện ngay dưới phần giới thiệu. */
  Section?: React.ComponentType<{ settings: SiteSettings; own?: boolean }>;
}) {
  const settings = await getSettings();
  const pages = settings.placeholder_pages;
  const page = pages[slug] as PlaceholderPage | undefined;
  const title = page?.title ?? 'Trang đang được xây';
  const zalo = zaloUrl(settings.shop_contact);

  return (
    <SiteFrame>
      <div className="container info">
        <h1>{title}</h1>
        <div>
          {page?.body && <RichBlock text={page.body} />}
          <div className="btn-row">
            {zalo && (
              <ZaloButton
                href={zalo}
                message={`Chào shop, mình muốn hỏi về: ${page?.eyebrow || title}.`}
                className="btn btn-zalo"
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
      {Section && <Section settings={settings} own />}
    </SiteFrame>
  );
}

/** Tiêu đề tab trình duyệt, lấy cùng nguồn. */
export async function infoTitle(slug: string): Promise<string> {
  const { placeholder_pages: pages } = await getSettings();
  return (pages[slug] as PlaceholderPage | undefined)?.title ?? 'Đang xây dựng';
}
