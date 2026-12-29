import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { ItemCard } from '@/components/catalog/ItemCard';
import { ActiveFilterChips, FilterSidebar, SortControl } from '@/components/catalog/FilterSidebar';
import { Pagination } from '@/components/ui/Pagination';
import { ZaloButton } from '@/components/ui/ZaloButton';
import { SiteFooter, SiteHeader, TrustStrip, UtilityBar } from '@/components/ui/SiteChrome';
import { RichText } from '@/lib/richtext';
import { getCategories, getFacets, getItems, getSettings } from '@/lib/server/public';
import { zaloUrl } from '@/lib/zalo';

export const metadata: Metadata = {
  title: 'Đàn đang có sẵn',
  description: 'Guitar mới đang có tại shop. Mỗi cây có trang riêng với ảnh, giá và thông số.',
};

type SearchParams = Record<string, string | string[] | undefined>;

/** Chia hết cho 2 và 3 cột, để hàng cuối của trang không bị lẻ. */
const PAGE_SIZE = 12;

function one(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function many(value: string | string[] | undefined): string[] {
  if (!value) return [];
  return Array.isArray(value) ? value : [value];
}

/** Số trên URL do khách gõ được, sai thì bỏ qua chứ không báo lỗi. */
function int(value: string | string[] | undefined): number | undefined {
  const n = Number(one(value) || NaN);
  return Number.isSafeInteger(n) && n >= 0 ? n : undefined;
}

export default async function ItemListPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const sp = await searchParams;
  const page = int(sp.page) ?? 0;

  const filters = {
    category: one(sp.category),
    brand: many(sp.brand),
    priceMin: int(sp.priceMin),
    priceMax: int(sp.priceMax),
    weightMax: int(sp.weightMax),
    q: one(sp.q)?.trim() || undefined,
  };

  const [result, facets, categories, settings] = await Promise.all([
    getItems({ ...filters, sort: one(sp.sort) ?? 'newest', page, size: PAGE_SIZE }),
    getFacets(filters),
    getCategories(),
    getSettings(),
  ]);
  const text = settings.catalog_page;
  const zalo = zaloUrl(settings.shop_contact);
  // Shop chưa đăng cây nào: không có gì để lọc, nên không bày bộ lọc rỗng.
  const noStock = facets.categories.length === 0;

  const items = result.content;
  const total = result.totalElements;
  // Tên lấy từ danh mục chứ không từ bộ lọc: loại đang hết hàng vẫn phải hiện đúng tên.
  const categoryName = categories.find((c) => c.slug === filters.category)?.name;
  const heading = filters.q ? `Tìm “${filters.q}”` : (categoryName ?? text.title);
  const narrowed =
    filters.brand.length > 0 || [filters.priceMin, filters.priceMax, filters.weightMax].some((v) => v !== undefined);
  const soldOut = categoryName && !filters.q && !narrowed;
  const nothing = noStock
    ? {
        title: settings.home_sections.newest.emptyTitle,
        body: settings.home_sections.newest.emptyBody ?? '',
        ask: 'Chào shop, mình muốn hỏi mua đàn.',
      }
    : soldOut
      ? {
          title: `Shop đang hết ${categoryName.toLowerCase()}.`,
          body: 'Nhắn Zalo để shop báo bạn khi có hàng.',
          ask: `Chào shop, khi nào có ${categoryName.toLowerCase()} thì báo mình với.`,
        }
      : {
          title: filters.q ? `Không tìm thấy “${filters.q}”.` : text.emptyTitle,
          body:
            filters.q && !narrowed && !categoryName
              ? 'Thử gõ ngắn hơn, ví dụ chỉ tên hãng, hoặc nhắn Zalo để shop tìm giúp bạn.'
              : text.emptyBody,
          ask: filters.q
            ? `Chào shop, mình đang tìm “${filters.q}”, shop có không?`
            : 'Chào shop, mình tìm trên web chưa thấy cây hợp ý. Mình cần: ',
        };
  const firstIndex = page * PAGE_SIZE + 1;
  const lastIndex = Math.min((page + 1) * PAGE_SIZE, total);

  // Link cũ trỏ tới trang không còn (đàn đã bán bớt): đưa về đầu danh sách.
  if (total > 0 && items.length === 0) {
    const first = new URLSearchParams();
    for (const [key, value] of Object.entries(sp)) if (key !== 'page') many(value).forEach((v) => first.append(key, v));
    redirect(`/dan${first.size ? `?${first}` : ''}`);
  }

  return (
    <>
      <UtilityBar />
      <SiteHeader />
      <TrustStrip />

      <div className="container" style={{ padding: '24px var(--container-pad) 20px' }}>
        <nav
          style={{ fontSize: 'var(--text-sm)', color: 'var(--color-muted)', display: 'flex', gap: 8 }}
          aria-label="Đường dẫn"
        >
          <Link href="/" style={{ color: 'var(--color-muted)' }}>
            Trang chủ
          </Link>
          <span>/</span>
          <span style={{ color: 'var(--color-ink)' }}>{heading}</span>
        </nav>

        <div
          style={{
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'space-between',
            gap: 'var(--sp-6)',
            paddingTop: 14,
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <h1 style={{ fontSize: 'var(--h1-page)', fontWeight: 700 }}>{heading}</h1>
            {total > 0 && (
              <p style={{ fontSize: 'var(--text-base)', color: 'var(--color-muted)' }}>
                {filters.q || categoryName || narrowed ? (
                  `${total} cây khớp`
                ) : (
                  <RichText text={text.subtitle} vars={{ count: total }} />
                )}
              </p>
            )}
          </div>
        </div>
      </div>

      <div
        className="container listing-grid"
        style={{
          padding: '0 var(--container-pad) 56px',
          display: 'grid',
          gridTemplateColumns: noStock ? 'minmax(0, 1fr)' : '264px minmax(0, 1fr)',
          gap: 34,
          alignItems: 'start',
        }}
      >
        {!noStock && (
          <Suspense fallback={<div className="card skeleton filters-skeleton" />}>
            <FilterSidebar facets={facets} total={total} />
          </Suspense>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {!noStock && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
              <Suspense fallback={null}>
                <ActiveFilterChips facets={facets} categoryName={categoryName} />
              </Suspense>
              <div style={{ flexGrow: 1 }} />
              {total > 0 && (
                <>
                  <span style={{ fontSize: 13.5, color: 'var(--color-muted)' }}>
                    {`${firstIndex}–${lastIndex} trong ${total} cây`}
                  </span>
                  <Suspense fallback={null}>
                    <SortControl />
                  </Suspense>
                </>
              )}
            </div>
          )}

          {items.length === 0 ? (
            <div className="empty">
              <b>{nothing.title}</b>
              <span style={{ color: 'var(--color-muted)' }}>
                <RichText text={nothing.body} />
              </span>
              <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'center' }}>
                {zalo && (
                  <ZaloButton href={zalo} message={nothing.ask} className="btn btn-brass btn-sm">
                    Nhắn Zalo cho shop
                  </ZaloButton>
                )}
                {!noStock && (
                  <Link href="/dan" className="btn btn-alt btn-sm">
                    Xem tất cả đàn đang có
                  </Link>
                )}
              </div>
            </div>
          ) : (
            <div className="grid-3 item-grid">
              {items.map((item) => (
                <ItemCard key={item.id} item={item} />
              ))}
            </div>
          )}

          <Pagination
            page={page}
            totalPages={result.totalPages}
            basePath="/dan"
            params={sp}
          />
        </div>
      </div>

      <SiteFooter />
    </>
  );
}
