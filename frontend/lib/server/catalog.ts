import {
  PHOTO_KIND_LABEL,
  STATUS_LABEL,
  type CategoryView,
  type InspectionView,
  type ItemCard,
  type ItemDetail,
  type ItemFilters,
  type ItemStatus,
  type PageResponse,
  type PhotoKind,
} from '@/lib/types';
import { PRICE_BANDS, WEIGHT_BANDS, type Band } from '@/lib/bands';
import type { Db } from './db';
import { mediaUrl } from './media';

/** Đọc danh mục đàn. Phần ghi nằm ở admin-items.ts và admin-taxonomy.ts. */

export interface ItemQuery {
  status?: ItemStatus;
  category?: string;
  brand?: string[];
  priceMin?: number;
  priceMax?: number;
  weightMax?: number;
  q?: string;
  sort?: string;
  page?: number;
  size?: number;
}

const FROM = `
  from items i
  join product_models m on m.id = i.product_model_id
  join categories c on c.id = m.category_id
  left join brands b on b.id = m.brand_id`;

const CARD_COLUMNS = `
  i.id, i.slug, i.sku, i.title, i.weight_grams, i.year_made, i.made_in,
  i.price_vnd, i.compare_at_price_vnd, i.quantity, i.status, i.accepts_offers, i.published_at,
  b.name as brand_name, c.name as category_name, c.slug as category_slug,
  (select p.r2_key from item_photos p where p.item_id = i.id
    order by (p.kind = 'MAIN') desc, p.sort_order, p.id limit 1) as main_key`;

interface CardRow {
  id: number;
  slug: string;
  sku: string;
  title: string;
  weight_grams: number | null;
  year_made: number | null;
  made_in: string | null;
  price_vnd: number;
  compare_at_price_vnd: number | null;
  quantity: number;
  status: ItemStatus;
  accepts_offers: boolean;
  published_at: Date | null;
  brand_name: string | null;
  category_name: string;
  category_slug: string;
  main_key: string | null;
}

function toCard(r: CardRow): ItemCard {
  return {
    id: r.id,
    slug: r.slug,
    sku: r.sku,
    title: r.title,
    brandName: r.brand_name,
    categoryName: r.category_name,
    categorySlug: r.category_slug,
    weightGrams: r.weight_grams,
    yearMade: r.year_made,
    madeIn: r.made_in,
    priceVnd: r.price_vnd,
    compareAtPriceVnd: r.compare_at_price_vnd,
    quantity: r.quantity,
    status: r.status,
    statusLabel: STATUS_LABEL[r.status],
    acceptsOffers: r.accepts_offers,
    mainPhotoUrl: r.main_key ? mediaUrl(r.main_key) : null,
    publishedAt: r.published_at?.toISOString() ?? null,
  };
}

const SORTS: Record<string, string> = {
  price_asc: 'i.price_vnd asc, i.id desc',
  price_desc: 'i.price_vnd desc, i.id desc',
  weight_asc: 'i.weight_grams asc, i.id desc',
  sku: 'i.sku asc',
  newest: 'i.published_at desc, i.id desc',
};

/** Điều kiện SQL của một bộ lọc, giá trị nối tiếp vào `values`. */
function conditions(query: ItemQuery, values: unknown[]): string[] {
  const where = ['i.deleted_at is null'];
  const add = (condition: string, value: unknown) => {
    values.push(value);
    where.push(condition.replaceAll('?', `$${values.length}`));
  };

  if (query.status) add('i.status = ?', query.status);
  if (query.category) add('c.slug = ?', query.category);
  if (query.brand?.length) add('b.slug = any(?::text[])', query.brand);
  if (query.priceMin !== undefined) add('i.price_vnd >= ?::bigint', query.priceMin);
  if (query.priceMax !== undefined) add('i.price_vnd <= ?::bigint', query.priceMax);
  if (query.weightMax !== undefined) add('i.weight_grams <= ?::bigint', query.weightMax);
  // Từng chữ phải có mặt, không cần đúng thứ tự: gõ "sqoe trắng" vẫn ra "SQOE SEST200 trắng".
  for (const word of (query.q ?? '').toLowerCase().split(/\s+/).filter(Boolean).slice(0, 8)) {
    add(
      `lower(concat_ws(e'\\n', i.title, i.sku, i.serial_no, m.name, b.name, c.name)) like ?`,
      `%${word.replace(/[\\%_]/g, '\\$&')}%`,
    );
  }

  return where;
}

export async function searchItems(db: Db, query: ItemQuery): Promise<PageResponse<ItemCard>> {
  const values: unknown[] = [];
  const where = conditions(query, values);

  const size = Math.min(Math.max(Math.trunc(query.size ?? 12) || 1, 1), 60);
  const page = Math.min(Math.max(Math.trunc(query.page ?? 0) || 0, 0), 100_000);
  const filter = `where ${where.join(' and ')}`;
  const order = SORTS[query.sort ?? 'newest'] ?? SORTS.newest;

  const { rows: counted } = await db.query<{ total: number }>(`select count(*) as total ${FROM} ${filter}`, values);
  const { rows } = await db.query<CardRow>(
    `select ${CARD_COLUMNS} ${FROM} ${filter} order by ${order} limit ${size} offset ${page * size}`,
    values,
  );

  const totalElements = counted[0].total;
  return {
    content: rows.map(toCard),
    page,
    size,
    totalElements,
    totalPages: Math.ceil(totalElements / size),
  };
}

/** Trả null nếu không có, hoặc đã xóa. */
export async function findItem(db: Db, by: { id: number } | { slug: string }): Promise<ItemDetail | null> {
  const [column, value] = 'id' in by ? ['i.id', by.id] : ['i.slug', by.slug];
  const { rows } = await db.query<
    CardRow & {
      serial_no: string | null;
      summary: string | null;
      model_name: string;
      model_slug: string;
      model_description: string | null;
      specs: Record<string, string>;
    }
  >(
    `select ${CARD_COLUMNS}, i.serial_no, i.summary, m.name as model_name, m.slug as model_slug,
            m.description as model_description, m.specs
     ${FROM} where ${column} = $1 and i.deleted_at is null`,
    [value],
  );
  const item = rows[0];
  if (!item) return null;

  const { rows: photos } = await db.query<{
    id: number;
    r2_key: string;
    kind: PhotoKind;
    sort_order: number;
    alt_text: string | null;
  }>('select id, r2_key, kind, sort_order, alt_text from item_photos where item_id = $1 order by sort_order, id', [
    item.id,
  ]);
  return {
    card: toCard(item),
    serialNo: item.serial_no,
    summary: item.summary,
    modelName: item.model_name,
    modelSlug: item.model_slug,
    modelDescription: item.model_description,
    specs: item.specs,
    photos: photos.map((p) => ({
      id: p.id,
      key: p.r2_key,
      url: mediaUrl(p.r2_key),
      kind: p.kind,
      kindLabel: PHOTO_KIND_LABEL[p.kind],
      sortOrder: p.sort_order,
      altText: p.alt_text,
    })),
    inspection: await latestInspection(db, item.id),
  };
}

async function latestInspection(db: Db, itemId: number): Promise<InspectionView | null> {
  const { rows } = await db.query<{ id: number; checked_at: Date; note: string | null }>(
    'select id, checked_at, note from inspections where item_id = $1 order by checked_at desc, id desc limit 1',
    [itemId],
  );
  const inspection = rows[0];
  if (!inspection) return null;

  const { rows: checks } = await db.query<{
    code: string;
    label: string;
    group_name: string;
    passed: boolean;
    note: string | null;
  }>(
    `select code, label, group_name, passed, note from inspection_checks
      where inspection_id = $1 order by sort_order, id`,
    [inspection.id],
  );
  return {
    id: inspection.id,
    checkedAt: inspection.checked_at.toISOString(),
    note: inspection.note,
    passedCount: checks.filter((c) => c.passed).length,
    totalCount: checks.length,
    checks: checks.map((c) => ({
      code: c.code,
      label: c.label,
      groupName: c.group_name,
      passed: c.passed,
      note: c.note,
    })),
  };
}

/** Đàn cùng loại, còn bán, giá gần nhất. */
export async function relatedItems(db: Db, itemId: number, limit: number): Promise<ItemCard[]> {
  const { rows } = await db.query<CardRow>(
    `select ${CARD_COLUMNS} ${FROM}
       join (select x.price_vnd, xm.category_id from items x
               join product_models xm on xm.id = x.product_model_id where x.id = $1) self
         on self.category_id = m.category_id
      where i.deleted_at is null and i.status = 'AVAILABLE' and i.id <> $1
      order by abs(i.price_vnd - self.price_vnd), i.id
      limit $2`,
    [itemId, Math.min(Math.max(limit, 1), 12)],
  );
  return rows.map(toCard);
}

/**
 * Số cây đang bán theo từng nhóm, cho bộ lọc và menu. Mỗi nhóm đếm theo các bộ lọc
 * KHÁC đang bật, để con số bên cạnh đúng bằng số cây khách thấy sau khi bấm.
 */
export async function itemFilters(db: Db, query: ItemQuery = {}): Promise<ItemFilters> {
  const ON_SALE = `${FROM} where i.deleted_at is null and i.status = 'AVAILABLE'`;
  type Facet = { value: string; label: string; count: number };

  const facet = async (table: 'c' | 'b', skip: 'category' | 'brand') => {
    const values: unknown[] = [];
    const match = conditions({ ...query, [skip]: undefined }, values).join(' and ');
    const { rows } = await db.query<Facet>(
      `select ${table}.slug as value, ${table}.name as label, count(*) filter (where ${match}) as count
         ${ON_SALE} and ${table}.id is not null
        group by ${table}.slug, ${table}.name order by ${table}.name`,
      values,
    );
    return rows;
  };

  const bands = async (column: string, list: Band[], skip: Partial<ItemQuery>) => {
    const values: unknown[] = [];
    const match = conditions({ ...query, ...skip }, values).join(' and ');
    // Mốc là hằng số trong code nên ghép thẳng vào câu SQL.
    const cells = list.flatMap(({ min, max }, i) => {
      const inside = [min !== undefined && `${column} >= ${min}`, max !== undefined && `${column} <= ${max}`]
        .filter(Boolean)
        .join(' and ');
      return [`count(*) filter (where ${inside}) as t${i}`, `count(*) filter (where ${inside} and ${match}) as c${i}`];
    });
    const { rows } = await db.query<Record<string, number>>(`select ${cells.join(', ')} ${ON_SALE}`, values);
    return list.map((band, i) => ({ ...band, total: rows[0][`t${i}`], count: rows[0][`c${i}`] }));
  };

  const categories = await facet('c', 'category');
  const brands = await facet('b', 'brand');
  const prices = await bands('i.price_vnd', PRICE_BANDS, { priceMin: undefined, priceMax: undefined });
  const weights = await bands('i.weight_grams', WEIGHT_BANDS, { weightMax: undefined });

  return {
    categories,
    brands,
    prices: prices.filter((b) => b.total > 0),
    // Mốc sau không thêm được cây nào so với mốc trước thì thừa.
    weights: weights.filter((b, i) => b.total > (weights[i - 1]?.total ?? 0)),
  };
}

export async function allCategories(db: Db): Promise<CategoryView[]> {
  const { rows } = await db.query<CategoryView>(
    `select id, name, slug, parent_id as "parentId", sort_order as "sortOrder"
       from categories order by sort_order, name`,
  );
  return rows;
}
