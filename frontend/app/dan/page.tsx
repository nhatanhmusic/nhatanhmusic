import type { Metadata } from 'next';
import Link from 'next/link';
import { Suspense } from 'react';
import { ItemCard } from '@/components/catalog/ItemCard';
import { ActiveFilterChips, FilterSidebar, SortControl } from '@/components/catalog/FilterSidebar';
import { Pagination } from '@/components/ui/Pagination';
import { SiteFrame } from '@/components/ui/SiteChrome';
import { RichText } from '@/lib/richtext';
import { getFilters, getItems, getSettings } from '@/lib/server/public';
import { GRADE_ORDER } from '@/lib/types';
import { zaloUrl } from '@/lib/zalo';

export const metadata: Metadata = {
  title: 'Đàn & gear đang có sẵn',
  description:
    'Toàn bộ đàn đang có tại shop, mỗi cây một trang riêng với ảnh thật, cân nặng thật và danh sách khuyết điểm.',
};

type SearchParams = Record<string, string | string[] | undefined>;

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
  const wantedGrades = many(sp.grade);

  const query = {
    category: one(sp.category),
    brand: many(sp.brand),
    grade: GRADE_ORDER.filter((g) => wantedGrades.includes(g)),
    priceMin: int(sp.priceMin),
    priceMax: int(sp.priceMax),
    weightMax: int(sp.weightMax),
    q: one(sp.q),
    sort: one(sp.sort) ?? 'newest',
    page,
    size: PAGE_SIZE,
  };

  const [result, facets, settings] = await Promise.all([
    getItems(query),
    getFilters(),
    getSettings(),
  ]);
  const text = settings.catalog_page;
  const zalo = zaloUrl(settings.shop_contact);

  const items = result.content;
  const total = result.totalElements;
  const categoryName = facets.categories.find((c) => c.value === query.category)?.label;
  const heading = categoryName ?? text.title;
  const firstIndex = total === 0 ? 0 : page * PAGE_SIZE + 1;
  const lastIndex = Math.min((page + 1) * PAGE_SIZE, total);

  // Shop chưa đăng cây nào: không có gì để lọc, nên không bày bộ lọc rỗng.
  if (facets.categories.length === 0) {
    const { emptyTitle, emptyBody } = settings.home_sections.newest;
    return (
      <SiteFrame>
        <div className="container info">
          <h1>{heading}</h1>
          <div className="empty">
            <b>{emptyTitle}</b>
            <span>{emptyBody}</span>
            {zalo && (
              <a href={zalo} target="_blank" rel="noopener noreferrer" className="btn btn-zalo">
                Nhắn Zalo cho shop
              </a>
            )}
          </div>
        </div>
      </SiteFrame>
    );
  }

  return (
    <SiteFrame>
      <div className="container listing-head">
        <h1>{heading}</h1>
        <p>
          <RichText text={text.subtitle} vars={{ count: total }} />
        </p>
      </div>

      <div className="container listing">
        <Suspense fallback={<div className="skeleton" />}>
          <FilterSidebar facets={facets} />
        </Suspense>

        <div>
          <div className="listing-bar">
            <Suspense fallback={null}>
              <ActiveFilterChips facets={facets} />
            </Suspense>
            <span className="listing-count">
              {total === 0 ? 'Không có cây nào' : `${firstIndex}–${lastIndex} trong ${total} cây`}
            </span>
            <Suspense fallback={null}>
              <SortControl />
            </Suspense>
          </div>

          {items.length === 0 ? (
            <div className="empty">
              <b>{text.emptyTitle}</b>
              <span>
                <RichText text={text.emptyBody} />
              </span>
              <div className="btn-row">
                {zalo && (
                  <a href={zalo} target="_blank" rel="noopener noreferrer" className="btn btn-zalo">
                    Nhắn Zalo cho shop
                  </a>
                )}
                <Link href="/dan" className="btn btn-alt">
                  Xóa hết bộ lọc
                </Link>
              </div>
            </div>
          ) : (
            <div className="item-grid item-grid-3">
              {items.map((item) => (
                <ItemCard key={item.id} item={item} />
              ))}
            </div>
          )}

          <Pagination page={page} totalPages={result.totalPages} basePath="/dan" params={sp} />
        </div>
      </div>
    </SiteFrame>
  );
}
