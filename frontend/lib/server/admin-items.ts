import { NEXT_STATUSES, STATUS_LABEL, type ItemDetail, type ItemStatus, type PhotoKind } from '@/lib/types';
import { findItem } from './catalog';
import { withDb, withTransaction, type Db } from './db';
import { badRequest, conflict, notFound } from './errors';
import { INSPECTION_POINTS } from './inspection-template';
import { freeSlug, slugOf } from './slugs';
import { BodyReader } from './validate';

const STATUSES = ['DRAFT', 'AVAILABLE', 'RESERVED', 'SOLD', 'RETURNED'] as const;
const PHOTO_KINDS: readonly PhotoKind[] = ['MAIN', 'BACK', 'HEADSTOCK', 'BRIDGE', 'FRETBOARD', 'FLAW', 'OTHER'];
const INT_MAX = 2_147_483_647;

interface StatusFields {
  status: ItemStatus;
  published_at: Date | null;
  sold_at: Date | null;
}

/** MỌI chỗ đổi trạng thái đều phải qua đây. */
export function statusChange(current: StatusFields, to: ItemStatus, now = new Date()): StatusFields {
  const from = current.status;
  if (from === to) return current;
  if (!NEXT_STATUSES[from].includes(to)) {
    throw conflict(
      'ILLEGAL_STATE_TRANSITION',
      `Không chuyển được từ "${STATUS_LABEL[from]}" sang "${STATUS_LABEL[to]}".`,
    );
  }
  return {
    status: to,
    published_at: to === 'AVAILABLE' ? (current.published_at ?? now) : current.published_at,
    sold_at: to === 'SOLD' ? now : from === 'SOLD' ? null : current.sold_at,
  };
}

function readItem(body: unknown) {
  const r = new BodyReader(body);
  const item = {
    categoryId: r.requiredInteger('categoryId', 1, 'Chọn loại sản phẩm.'),
    brandId: r.integer('brandId', 1, 'Hãng không hợp lệ.'),
    /** Hãng chưa có trong danh sách: gõ tên, máy chủ tự thêm. */
    brandName: r.text('brandName'),
    sku: r.text('sku'),
    serialNo: r.text('serialNo'),
    title: r.requiredText('title', 'Nhập tên sản phẩm.'),
    slug: r.text('slug'),
    summary: r.text('summary'),
    weightGrams: r.integer('weightGrams', 1, 'Cân nặng phải lớn hơn 0.', INT_MAX),
    yearMade: r.integer('yearMade', 1900, 'Năm sản xuất chưa hợp lệ.', 9999),
    madeIn: r.text('madeIn'),
    priceVnd: r.requiredInteger('priceVnd', 0, 'Nhập giá bán.', 'Giá không được âm.'),
    compareAtPriceVnd: r.integer('compareAtPriceVnd', 0, 'Giá so sánh không được âm.'),
    quantity: r.integer('quantity', 1, 'Số lượng phải từ 1 đến 9999.', 9999),
    status: r.oneOf('status', STATUSES, 'Chọn trạng thái.'),
    acceptsOffers: r.boolean('acceptsOffers'),
    photos: r.list('photos').map((p) => ({
      key: typeof p.key === 'string' ? p.key.trim() : '',
      kind: PHOTO_KINDS.find((k) => k === p.kind) ?? 'OTHER',
      altText: typeof p.altText === 'string' ? p.altText.trim() || null : null,
    })),
  };
  r.done();
  return item;
}

type ItemInput = ReturnType<typeof readItem>;

/** `id` là null khi thêm cây mới. */
export async function saveItem(id: number | null, body: unknown): Promise<ItemDetail> {
  const input = readItem(body);
  return withTransaction(async (db) => {
    const current = id === null ? null : await lockItem(db, id);
    const modelId = await modelFor(db, input, current);

    const sku = input.sku ?? current?.sku ?? (await nextSku(db));
    if (current?.sku.toLowerCase() !== sku.toLowerCase()) {
      const { rows } = await db.query('select 1 from items where lower(sku) = lower($1) limit 1', [sku]);
      if (rows.length > 0) throw conflict('SKU_TAKEN', `Mã "${sku}" đã có sản phẩm khác dùng rồi.`);
    }

    // URL sạch, có SKU ở cuối để không trùng.
    const wanted = slugOf(input.slug) || slugOf(`${input.title}-${sku}`) || slugOf(sku);
    const slug = await freeSlug(db, 'items', wanted, current?.slug ?? null);
    const state = statusChange(current ?? { status: 'DRAFT', published_at: null, sold_at: null }, input.status);

    // Shop chỉ bán đàn mới, nên hai cột tình trạng và nguồn hàng luôn ghi một giá trị.
    const values = [
      modelId, sku, input.serialNo, input.title, slug, input.summary,
      'NEW', input.weightGrams, input.yearMade, input.madeIn, input.priceVnd,
      input.compareAtPriceVnd, 'NEW_STOCK', input.acceptsOffers,
      state.status, state.published_at, state.sold_at, input.quantity ?? current?.quantity ?? 1,
    ];
    const columns = `product_model_id, sku, serial_no, title, slug, summary, condition_grade, weight_grams,
      year_made, made_in, price_vnd, compare_at_price_vnd, source, accepts_offers, status, published_at, sold_at, quantity`;
    const params = values.map((_, i) => `$${i + 1}`).join(', ');

    const { rows } =
      id === null
        ? await db.query<{ id: number }>(`insert into items (${columns}) values (${params}) returning id`, values)
        : await db.query<{ id: number }>(
            `update items set (${columns}, updated_at) = (${params}, now()) where id = $${values.length + 1} returning id`,
            [...values, id],
          );
    const itemId = rows[0].id;
    await replacePhotos(db, itemId, input);
    return (await findItem(db, { id: itemId }))!;
  });
}

async function lockItem(db: Db, id: number) {
  const { rows } = await db.query<StatusFields & { sku: string; slug: string; title: string; product_model_id: number; quantity: number }>(
    'select sku, slug, title, product_model_id, quantity, status, published_at, sold_at from items where id = $1 and deleted_at is null for update',
    [id],
  );
  if (!rows[0]) throw notFound('cây đàn này');
  return rows[0];
}

/** NA-0001, NA-0002… Khóa trong transaction để hai người thêm cùng lúc không trùng mã. */
async function nextSku(db: Db): Promise<string> {
  await db.query("select pg_advisory_xact_lock(hashtext('items.sku'))");
  const { rows } = await db.query<{ n: number }>(
    `select coalesce(max(substring(sku from '^NA-([0-9]{1,9})$')::bigint), 0) + 1 as n from items`,
  );
  return `NA-${String(rows[0].n).padStart(4, '0')}`;
}

async function brandFor(db: Db, input: ItemInput): Promise<number | null> {
  if (input.brandName) {
    const { rows } = await db.query<{ id: number }>('select id from brands where lower(name) = lower($1) limit 1', [
      input.brandName,
    ]);
    if (rows[0]) return rows[0].id;
    const slug = await freeSlug(db, 'brands', slugOf(input.brandName), null);
    const { rows: added } = await db.query<{ id: number }>(
      'insert into brands (name, slug) values ($1, $2) returning id',
      [input.brandName, slug],
    );
    return added[0].id;
  }
  if (input.brandId !== null) {
    const { rows } = await db.query('select 1 from brands where id = $1', [input.brandId]);
    if (rows.length === 0) throw badRequest('BRAND_NOT_FOUND', 'Hãng không tồn tại.');
  }
  return input.brandId;
}

/**
 * Loại đàn và hãng nằm ở `product_models`, nhưng người nhập chỉ chọn loại và
 * hãng; model tương ứng tự tìm hoặc tự tạo, lấy tên theo tên sản phẩm.
 */
async function modelFor(
  db: Db,
  input: ItemInput,
  current: { title: string; product_model_id: number } | null,
): Promise<number> {
  const { rows: category } = await db.query('select 1 from categories where id = $1', [input.categoryId]);
  if (category.length === 0) throw badRequest('CATEGORY_NOT_FOUND', 'Loại sản phẩm không tồn tại.');
  const brandId = await brandFor(db, input);
  const name = input.title.slice(0, 200);

  if (current) {
    const { rows } = await db.query<{ category_id: number; brand_id: number | null; name: string; used: number }>(
      `select category_id, brand_id, name,
              (select count(*) from items i where i.product_model_id = m.id and i.deleted_at is null) as used
         from product_models m where id = $1`,
      [current.product_model_id],
    );
    const model = rows[0];
    const autoNamed = model.name === current.title.slice(0, 200);
    if (model.used <= 1) {
      await db.query(
        'update product_models set category_id = $2, brand_id = $3, name = $4, updated_at = now() where id = $1',
        [current.product_model_id, input.categoryId, brandId, autoNamed ? name : model.name],
      );
      return current.product_model_id;
    }
    // Model dùng chung: chỉ tách ra khi đổi loại hoặc hãng, để không đổi lây cây khác.
    if (model.category_id === input.categoryId && model.brand_id === brandId) return current.product_model_id;
  }

  const { rows: same } = await db.query<{ id: number }>(
    `select id from product_models
      where category_id = $1 and brand_id is not distinct from $2::bigint and lower(name) = lower($3)
        and is_unique and deleted_at is null order by id limit 1`,
    [input.categoryId, brandId, name],
  );
  if (same[0]) return same[0].id;

  const slug = await freeSlug(db, 'product_models', slugOf(name) || 'san-pham', null);
  const { rows: added } = await db.query<{ id: number }>(
    'insert into product_models (category_id, brand_id, name, slug) values ($1, $2, $3, $4) returning id',
    [input.categoryId, brandId, name, slug],
  );
  return added[0].id;
}

async function replacePhotos(db: Db, itemId: number, input: ItemInput) {
  const photos = input.photos.filter((p) => p.key);

  await db.query('delete from item_photos where item_id = $1', [itemId]);
  if (photos.length > 0) {
    await db.query(
      `insert into item_photos (item_id, r2_key, kind, alt_text, sort_order)
       select $1, key, kind, alt, ord - 1
         from unnest($2::text[], $3::text[], $4::text[]) with ordinality as t(key, kind, alt, ord) order by ord`,
      [itemId, photos.map((p) => p.key), photos.map((p) => p.kind), photos.map((p) => p.altText)],
    );
  }
}

export async function changeItemStatus(id: number, body: unknown): Promise<ItemDetail> {
  const r = new BodyReader(body);
  const to = r.oneOf('status', STATUSES, 'Chọn trạng thái.');
  r.done();
  return withTransaction(async (db) => {
    const state = statusChange(await lockItem(db, id), to);
    await db.query(
      'update items set status = $2, published_at = $3, sold_at = $4, updated_at = now() where id = $1',
      [id, state.status, state.published_at, state.sold_at],
    );
    return (await findItem(db, { id }))!;
  });
}

/**
 * Bán một cây. Còn nhiều cây thì trừ một và để hàng tiếp tục bán (kể cả khi đang
 * giữ chỗ: cây được giữ là cây vừa bán). Cây cuối cùng thì chuyển sang đã bán.
 */
export async function sellOne(id: number): Promise<ItemDetail> {
  return withTransaction(async (db) => {
    const item = await lockItem(db, id);
    if (item.status !== 'AVAILABLE' && item.status !== 'RESERVED') {
      throw conflict('NOT_ON_SALE', 'Chỉ bán được cây đang bán hoặc đang giữ chỗ.');
    }
    const last = item.quantity === 1;
    const state = statusChange(item, last ? 'SOLD' : 'AVAILABLE');
    await db.query(
      'update items set quantity = $2, status = $3, published_at = $4, sold_at = $5, updated_at = now() where id = $1',
      [id, last ? 1 : item.quantity - 1, state.status, state.published_at, state.sold_at],
    );
    return (await findItem(db, { id }))!;
  });
}

/** Xóa mềm: dữ liệu nghiệp vụ không DELETE thật. */
export async function deleteItem(id: number): Promise<void> {
  await withTransaction(async (db) => {
    const item = await lockItem(db, id);
    if (item.status === 'SOLD') throw conflict('ITEM_SOLD', 'Cây đã bán thì giữ lại để tra cứu, không xóa.');
    await db.query('update items set deleted_at = now(), updated_at = now() where id = $1', [id]);
    // Model tự tạo theo sản phẩm thì đi theo sản phẩm, không thì hãng đó bị coi là còn dùng mãi.
    await db.query(
      `update product_models m set deleted_at = now(), updated_at = now()
        where id = $1 and name = $2
          and not exists (select 1 from items i where i.product_model_id = m.id and i.deleted_at is null)`,
      [item.product_model_id, item.title.slice(0, 200)],
    );
  });
}

/** Mỗi cây giữ đúng một phiếu kiểm tra: ký lại thì thay phiếu cũ. */
export async function saveInspection(itemId: number, body: unknown): Promise<ItemDetail> {
  const r = new BodyReader(body);
  const note = r.text('note');
  const sent = new Map(r.list('checks').map((c) => [c.code, c]));
  r.done();

  // Duyệt theo mẫu chứ không theo dữ liệu gửi lên: thiếu điểm nào thì coi như chưa
  // đạt, không để sót âm thầm một điểm rồi vẫn khoe đạt 32/32.
  const checks = INSPECTION_POINTS.map((point) => {
    const c = sent.get(point.code);
    return { ...point, passed: c?.passed === true, note: typeof c?.note === 'string' ? c.note.trim() || null : null };
  });

  return withTransaction(async (db) => {
    await lockItem(db, itemId);
    const { rows: existing } = await db.query<{ id: number }>(
      'select id from inspections where item_id = $1 order by checked_at desc, id desc limit 1',
      [itemId],
    );
    const { rows } = existing[0]
      ? await db.query<{ id: number }>(
          'update inspections set note = $2, checked_at = now() where id = $1 returning id',
          [existing[0].id, note],
        )
      : await db.query<{ id: number }>('insert into inspections (item_id, note) values ($1, $2) returning id', [
          itemId,
          note,
        ]);

    await db.query('delete from inspection_checks where inspection_id = $1', [rows[0].id]);
    await db.query(
      `insert into inspection_checks (inspection_id, code, label, group_name, passed, note, sort_order)
       select $1, code, label, group_name, passed, note, ord
         from unnest($2::text[], $3::text[], $4::text[], $5::boolean[], $6::text[])
              with ordinality as t(code, label, group_name, passed, note, ord) order by ord`,
      [
        rows[0].id,
        checks.map((c) => c.code),
        checks.map((c) => c.label),
        checks.map((c) => c.groupName),
        checks.map((c) => c.passed),
        checks.map((c) => c.note),
      ],
    );
    return (await findItem(db, { id: itemId }))!;
  });
}

export async function deleteInspection(itemId: number): Promise<void> {
  await withDb((db) =>
    db.query(
      `delete from inspections where id =
         (select id from inspections where item_id = $1 order by checked_at desc, id desc limit 1)`,
      [itemId],
    ),
  );
}
