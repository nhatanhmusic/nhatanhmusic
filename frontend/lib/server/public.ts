import 'server-only';
import { unstable_cache } from 'next/cache';
import { cache } from 'react';
import { mergeSettings, type SiteSettings } from '@/lib/settings';
import { allCategories, findItem, itemFilters, relatedItems, searchItems, type ItemQuery } from './catalog';
import { withDb } from './db';
import { settingValues } from './site-settings';

/**
 * Dữ liệu cho các trang khách, nhớ tạm 30–60 giây để không hỏi database mỗi lượt
 * xem. Sửa ở trang quản trị thì chậm nhất chừng ấy sau trang khách đổi theo.
 *
 * Database lỗi thì các hàm này NÉM lỗi, không trả nội dung thay thế: Next.js giữ
 * nguyên bản trang tốt gần nhất, còn hơn ghi đè nó bằng "[SỐ HOTLINE]".
 */

const CATALOG_SECONDS = 60;
const SETTINGS_SECONDS = 30;

export const getItems = unstable_cache(
  (query: ItemQuery) => withDb((db) => searchItems(db, { ...query, status: 'AVAILABLE' })),
  ['items'],
  { revalidate: CATALOG_SECONDS },
);

/** Trả null nếu không có cây này, hoặc cây còn đang là bản nháp. */
export const getItem = cache(
  unstable_cache(
    async (slug: string) => {
      const item = await withDb((db) => findItem(db, { slug }));
      return item?.card.status === 'DRAFT' ? null : item;
    },
    ['item'],
    { revalidate: CATALOG_SECONDS },
  ),
);

export const getRelated = unstable_cache(
  (itemId: number, limit: number) => withDb((db) => relatedItems(db, itemId, limit)),
  ['related'],
  { revalidate: CATALOG_SECONDS },
);

export const getFilters = cache(
  unstable_cache(() => withDb((db) => itemFilters(db)), ['filters'], { revalidate: CATALOG_SECONDS }),
);

/** Bộ lọc của trang danh sách: số đếm theo những gì khách đang lọc. */
export const getFacets = unstable_cache(
  (query: ItemQuery) => withDb((db) => itemFilters(db, query)),
  ['facets'],
  { revalidate: CATALOG_SECONDS },
);

export const getCategories = cache(
  unstable_cache(() => withDb(allCategories), ['categories'], { revalidate: CATALOG_SECONDS }),
);

const storedSettings = unstable_cache(() => withDb(settingValues), ['settings'], {
  revalidate: SETTINGS_SECONDS,
});

/**
 * Ghép giá trị mặc định SAU khi đọc bộ nhớ tạm: bản nhớ từ lần build trước có thể
 * chưa có khối mới thêm, ghép bên trong thì trang vỡ vì thiếu khối đó.
 */
export const getSettings: () => Promise<SiteSettings> = cache(async () => mergeSettings(await storedSettings()));
