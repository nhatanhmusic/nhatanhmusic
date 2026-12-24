import { GRADE_ORDER, STATUS_LABEL, type ItemDetail, type ItemStatus, type ModelOption, type PhotoKind } from '@/lib/types';
import { findItem } from './catalog';
import { withDb, withTransaction, type Db } from './db';
import { badRequest, conflict, notFound } from './errors';
import { INSPECTION_POINTS } from './inspection-template';
import { freeSlug, slugOf } from './slugs';
import { BodyReader } from './validate';

const STATUSES = ['DRAFT', 'AVAILABLE', 'RESERVED', 'SOLD', 'RETURNED'] as const;
const SOURCES = ['PURCHASED', 'NEW_STOCK', 'CONSIGNMENT'] as const;
const PHOTO_KINDS: readonly PhotoKind[] = ['MAIN', 'BACK', 'HEADSTOCK', 'BRIDGE', 'FRETBOARD', 'FLAW', 'OTHER'];
const INT_MAX = 2_147_483_647;

/**
 * Luồng trạng thái. MỌI chỗ đổi trạng thái đều phải qua `statusChange`.
 *
 * DRAFT -> AVAILABLE -> RESERVED -> SOLD -> RETURNED -> AVAILABLE
 */
const ALLOWED: Record<ItemStatus, readonly ItemStatus[]> = {
  DRAFT: ['AVAILABLE'],
  AVAILABLE: ['DRAFT', 'RESERVED', 'SOLD'],
  RESERVED: ['AVAILABLE', 'SOLD'],
  SOLD: ['RETURNED'],
  RETURNED: ['AVAILABLE'],
};

interface StatusFields {
  status: ItemStatus;
  published_at: Date | null;
  sold_at: Date | null;
}

export function statusChange(current: StatusFields, to: ItemStatus, now = new Date()): StatusFields {
  const from = current.status;
  if (from === to) return current;
  if (!ALLOWED[from].includes(to)) {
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
    productModelId: r.requiredInteger('productModelId', 1, 'Chọn model sản phẩm.'),
    sku: r.requiredText('sku', 'SKU không được để trống.'),
    serialNo: r.text('serialNo'),
    title: r.requiredText('title', 'Tiêu đề không được để trống.'),
    slug: r.text('slug'),
    summary: r.text('summary'),
    conditionGrade: r.oneOf('conditionGrade', GRADE_ORDER, 'Chọn mức tình trạng.'),
    weightGrams: r.integer('weightGrams', 1, 'Cân nặng phải lớn hơn 0.', INT_MAX),
    yearMade: r.integer('yearMade', 1900, 'Năm sản xuất chưa hợp lệ.', 9999),
    madeIn: r.text('madeIn'),
    priceVnd: r.requiredInteger('priceVnd', 0, 'Nhập giá bán.', 'Giá không được âm.'),
    compareAtPriceVnd: r.integer('compareAtPriceVnd', 0, 'Giá so sánh không được âm.'),
    status: r.oneOf('status', STATUSES, 'Chọn trạng thái.'),
    source: r.oneOf('source', SOURCES, 'Chọn nguồn gốc.'),
    acceptsOffers: r.boolean('acceptsOffers'),
    photos: r.list('photos').map((p) => ({
      key: typeof p.key === 'string' ? p.key.trim() : '',
      kind: PHOTO_KINDS.find((k) => k === p.kind) ?? 'OTHER',
      altText: typeof p.altText === 'string' ? p.altText.trim() || null : null,
    })),
    flaws: r.list('flaws').map((f) => ({
      title: typeof f.title === 'string' ? f.title.trim() : '',
      description: typeof f.description === 'string' ? f.description.trim() || null : null,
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
    await assertUniqueModel(db, input.productModelId);

    if (current?.sku.toLowerCase() !== input.sku.toLowerCase()) {
      const { rows } = await db.query('select 1 from items where lower(sku) = lower($1) limit 1', [input.sku]);
      if (rows.length > 0) throw conflict('SKU_TAKEN', `SKU "${input.sku}" đã có cây khác dùng rồi.`);
    }

    // URL sạch, có SKU ở cuối để không trùng.
    const wanted = slugOf(input.slug) || slugOf(`${input.title}-${input.sku}`) || slugOf(input.sku);
    const slug = await freeSlug(db, 'items', wanted, current?.slug ?? null);
    const state = statusChange(current ?? { status: 'DRAFT', published_at: null, sold_at: null }, input.status);

    const values = [
      input.productModelId, input.sku, input.serialNo, input.title, slug, input.summary,
      input.conditionGrade, input.weightGrams, input.yearMade, input.madeIn, input.priceVnd,
      input.compareAtPriceVnd, input.source, input.acceptsOffers,
      state.status, state.published_at, state.sold_at,
    ];
    const columns = `product_model_id, sku, serial_no, title, slug, summary, condition_grade, weight_grams,
      year_made, made_in, price_vnd, compare_at_price_vnd, source, accepts_offers, status, published_at, sold_at`;
    const params = values.map((_, i) => `$${i + 1}`).join(', ');

    const { rows } =
      id === null
        ? await db.query<{ id: number }>(`insert into items (${columns}) values (${params}) returning id`, values)
        : await db.query<{ id: number }>(
            `update items set (${columns}, updated_at) = (${params}, now()) where id = $${values.length + 1} returning id`,
            [...values, id],
          );
    const itemId = rows[0].id;
    await replacePhotosAndFlaws(db, itemId, input);
    return (await findItem(db, { id: itemId }))!;
  });
}

async function lockItem(db: Db, id: number) {
  const { rows } = await db.query<StatusFields & { sku: string; slug: string }>(
    'select sku, slug, status, published_at, sold_at from items where id = $1 and deleted_at is null for update',
    [id],
  );
  if (!rows[0]) throw notFound('cây đàn này');
  return rows[0];
}

async function assertUniqueModel(db: Db, modelId: number) {
  const { rows } = await db.query<{ is_unique: boolean }>('select is_unique from product_models where id = $1', [modelId]);
  if (!rows[0]) throw badRequest('MODEL_NOT_FOUND', 'Model sản phẩm không tồn tại.');
  if (!rows[0].is_unique) {
    throw badRequest('MODEL_NOT_UNIQUE', 'Model này là phụ kiện tính theo số lượng tồn, không tạo từng cây được.');
  }
}

async function replacePhotosAndFlaws(db: Db, itemId: number, input: ItemInput) {
  const photos = input.photos.filter((p) => p.key);
  const flaws = input.flaws.filter((f) => f.title);

  await db.query('delete from item_photos where item_id = $1', [itemId]);
  await db.query('delete from item_flaws where item_id = $1', [itemId]);
  if (photos.length > 0) {
    await db.query(
      `insert into item_photos (item_id, r2_key, kind, alt_text, sort_order)
       select $1, key, kind, alt, ord - 1
         from unnest($2::text[], $3::text[], $4::text[]) with ordinality as t(key, kind, alt, ord) order by ord`,
      [itemId, photos.map((p) => p.key), photos.map((p) => p.kind), photos.map((p) => p.altText)],
    );
  }
  if (flaws.length > 0) {
    await db.query(
      `insert into item_flaws (item_id, title, description, sort_order)
       select $1, title, description, ord - 1
         from unnest($2::text[], $3::text[]) with ordinality as t(title, description, ord) order by ord`,
      [itemId, flaws.map((f) => f.title), flaws.map((f) => f.description)],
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

/** Xóa mềm: dữ liệu nghiệp vụ không DELETE thật. */
export async function deleteItem(id: number): Promise<void> {
  await withTransaction(async (db) => {
    const item = await lockItem(db, id);
    if (item.status === 'SOLD') throw conflict('ITEM_SOLD', 'Cây đã bán thì giữ lại để tra cứu, không xóa.');
    await db.query('update items set deleted_at = now(), updated_at = now() where id = $1', [id]);
  });
}

export function modelOptions(): Promise<ModelOption[]> {
  return withDb(async (db) => {
    const { rows } = await db.query<ModelOption>(
      `select m.id, m.name, m.slug, b.name as "brandName", c.name as "categoryName", m.is_unique as "unique"
         from product_models m join categories c on c.id = m.category_id left join brands b on b.id = m.brand_id
        where m.deleted_at is null order by m.id`,
    );
    return rows;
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
