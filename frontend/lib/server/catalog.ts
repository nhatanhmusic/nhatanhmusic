import {
  GRADE_LABEL,
  GRADE_ORDER,
  PHOTO_KIND_LABEL,
  STATUS_LABEL,
  type CategoryView,
  type ConditionGrade,
  type InspectionView,
  type ItemCard,
  type ItemDetail,
  type ItemFilters,
  type ItemSource,
  type ItemStatus,
  type PageResponse,
  type PhotoKind,
} from '@/lib/types';
import type { Db } from './db';
import { mediaUrl } from './media';

/** Đọc danh mục đàn. Phần ghi nằm ở admin-items.ts và admin-taxonomy.ts. */

export interface ItemQuery {
  status?: ItemStatus;
  category?: string;
  brand?: string[];
  grade?: ConditionGrade[];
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
  i.id, i.slug, i.sku, i.title, i.condition_grade, i.weight_grams, i.year_made, i.made_in,
  i.price_vnd, i.compare_at_price_vnd, i.status, i.source, i.accepts_offers, i.published_at,
  b.name as brand_name, c.name as category_name, c.slug as category_slug,
  (select count(*) from item_flaws f where f.item_id = i.id) as flaw_count,
  (select p.r2_key from item_photos p where p.item_id = i.id
    order by (p.kind = 'MAIN') desc, p.sort_order, p.id limit 1) as main_key`;

interface CardRow {
  id: number;
  slug: string;
  sku: string;
  title: string;
  condition_grade: ConditionGrade;
  weight_grams: number | null;
  year_made: number | null;
  made_in: string | null;
  price_vnd: number;
  compare_at_price_vnd: number | null;
  status: ItemStatus;
  source: ItemSource;
  accepts_offers: boolean;
  published_at: Date | null;
  brand_name: string | null;
  category_name: string;
  category_slug: string;
  flaw_count: number;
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
    conditionGrade: r.condition_grade,
    conditionLabel: GRADE_LABEL[r.condition_grade],
    weightGrams: r.weight_grams,
    yearMade: r.year_made,
    madeIn: r.made_in,
    priceVnd: r.price_vnd,
    compareAtPriceVnd: r.compare_at_price_vnd,
    status: r.status,
    statusLabel: STATUS_LABEL[r.status],
    source: r.source,
    acceptsOffers: r.accepts_offers,
    flawCount: r.flaw_count,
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

export async function searchItems(db: Db, query: ItemQuery): Promise<PageResponse<ItemCard>> {
  const where = ['i.deleted_at is null'];
  const values: unknown[] = [];
  const add = (condition: string, value: unknown) => {
    values.push(value);
    where.push(condition.replaceAll('?', `$${values.length}`));
  };

  if (query.status) add('i.status = ?', query.status);
  if (query.category) add('c.slug = ?', query.category);
  if (query.brand?.length) add('b.slug = any(?::text[])', query.brand);
  if (query.grade?.length) add('i.condition_grade = any(?::text[])', query.grade);
  if (query.priceMin !== undefined) add('i.price_vnd >= ?::bigint', query.priceMin);
  if (query.priceMax !== undefined) add('i.price_vnd <= ?::bigint', query.priceMax);
  if (query.weightMax !== undefined) add('i.weight_grams <= ?::bigint', query.weightMax);
  const keyword = query.q?.trim();
  if (keyword) {
    add(
      `lower(concat_ws(e'\\n', i.title, i.sku, i.serial_no, m.name)) like ?`,
      `%${keyword.toLowerCase().replace(/[\\%_]/g, '\\$&')}%`,
    );
  }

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
  const { rows: flaws } = await db.query<{
    id: number;
    title: string;
    description: string | null;
    photo_id: number | null;
  }>('select id, title, description, photo_id from item_flaws where item_id = $1 order by sort_order, id', [item.id]);

  const photoKeys = new Map(photos.map((p) => [p.id, p.r2_key]));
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
    flaws: flaws.map((f) => {
      const key = f.photo_id === null ? undefined : photoKeys.get(f.photo_id);
      return {
        id: f.id,
        title: f.title,
        description: f.description,
        photoId: f.photo_id,
        photoUrl: key ? mediaUrl(key) : null,
      };
    }),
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

/** Số cây đang bán theo từng nhóm, cho bộ lọc và menu. */
export async function itemFilters(db: Db): Promise<ItemFilters> {
  const ON_SALE = `${FROM} where i.deleted_at is null and i.status = 'AVAILABLE'`;
  type Facet = { value: string; label: string; count: number };

  const { rows: categories } = await db.query<Facet>(
    `select c.slug as value, c.name as label, count(*) as count ${ON_SALE} group by c.slug, c.name order by c.name`,
  );
  const { rows: brands } = await db.query<Facet>(
    `select b.slug as value, b.name as label, count(*) as count ${ON_SALE} and b.id is not null
      group by b.slug, b.name order by b.name`,
  );
  const { rows: grades } = await db.query<{ value: ConditionGrade; count: number }>(
    `select i.condition_grade as value, count(*) as count ${ON_SALE} group by i.condition_grade`,
  );
  const { rows: range } = await db.query<{ min: number; max: number }>(
    `select coalesce(min(i.price_vnd), 0) as min, coalesce(max(i.price_vnd), 0) as max ${ON_SALE}`,
  );

  const gradeCounts = new Map(grades.map((g) => [g.value, g.count]));
  return {
    categories,
    brands,
    // Đủ sáu mức theo đúng thứ tự, kể cả mức đang không có cây nào.
    grades: GRADE_ORDER.map((g) => ({ value: g, label: GRADE_LABEL[g], count: gradeCounts.get(g) ?? 0 })),
    minPriceVnd: range[0].min,
    maxPriceVnd: range[0].max,
  };
}

export async function allCategories(db: Db): Promise<CategoryView[]> {
  const { rows } = await db.query<CategoryView>(
    `select id, name, slug, parent_id as "parentId", sort_order as "sortOrder"
       from categories order by sort_order, name`,
  );
  return rows;
}
