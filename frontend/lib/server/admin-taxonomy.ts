import type { BrandRow, CategoryRow, ModelView } from '@/lib/types';
import { withDb, withTransaction, type Db } from './db';
import { badRequest, conflict, notFound } from './errors';
import { freeSlug, slugOf } from './slugs';
import { BodyReader } from './validate';

/** Hãng, danh mục và model — để thêm một cây đàn hãng mới không phải gọi thợ code. */

const INT_MAX = 2_147_483_647;

async function currentSlug(
  db: Db,
  table: 'brands' | 'categories' | 'product_models',
  id: number | null,
  what: string,
): Promise<string | null> {
  if (id === null) return null;
  const { rows } = await db.query<{ slug: string }>(`select slug from ${table} where id = $1 for update`, [id]);
  if (!rows[0]) throw notFound(what);
  return rows[0].slug;
}

// ---- Hãng ----

export function brandRows(): Promise<BrandRow[]> {
  return withDb(async (db) => {
    const { rows } = await db.query<BrandRow>(
      `select b.id, b.name, b.slug,
              (select count(*) from product_models m where m.brand_id = b.id and m.deleted_at is null) as "modelCount"
         from brands b order by b.name`,
    );
    return rows;
  });
}

export async function saveBrand(id: number | null, body: unknown): Promise<BrandRow> {
  const r = new BodyReader(body);
  const name = r.requiredText('name', 'Tên hãng không được để trống.');
  const wanted = r.text('slug');
  r.done();
  return withTransaction(async (db) => {
    const slug = await freeSlug(db, 'brands', slugOf(wanted ?? name), await currentSlug(db, 'brands', id, 'hãng này'));
    const { rows } =
      id === null
        ? await db.query<BrandRow>('insert into brands (name, slug) values ($1, $2) returning id, name, slug', [name, slug])
        : await db.query<BrandRow>(
            'update brands set name = $1, slug = $2, updated_at = now() where id = $3 returning id, name, slug',
            [name, slug, id],
          );
    return { ...rows[0], modelCount: 0 };
  });
}

export async function deleteBrand(id: number): Promise<void> {
  await withTransaction(async (db) => {
    const { rows } = await db.query('select 1 from product_models where brand_id = $1 and deleted_at is null limit 1', [id]);
    if (rows.length > 0) {
      throw conflict('BRAND_IN_USE', 'Còn sản phẩm đang thuộc hãng này. Chuyển chúng sang hãng khác trước đã.');
    }
    // Còn lại chỉ là model đã xóa mềm; gỡ hãng ra để khóa ngoại không chặn.
    await db.query('update product_models set brand_id = null where brand_id = $1', [id]);
    await db.query('delete from brands where id = $1', [id]);
  });
}

// ---- Danh mục ----

export function categoryRows(): Promise<CategoryRow[]> {
  return withDb(async (db) => {
    const { rows } = await db.query<CategoryRow>(
      `select c.id, c.name, c.slug, c.sort_order as "sortOrder",
              (select count(*) from product_models m where m.category_id = c.id and m.deleted_at is null) as "modelCount"
         from categories c order by c.sort_order, c.name`,
    );
    return rows;
  });
}

export async function saveCategory(id: number | null, body: unknown): Promise<CategoryRow> {
  const r = new BodyReader(body);
  const name = r.requiredText('name', 'Tên danh mục không được để trống.');
  const wanted = r.text('slug');
  const sortOrder = r.integer('sortOrder', -INT_MAX, 'Thứ tự phải là số nguyên.', INT_MAX) ?? 0;
  r.done();
  return withTransaction(async (db) => {
    const slug = await freeSlug(
      db, 'categories', slugOf(wanted ?? name), await currentSlug(db, 'categories', id, 'danh mục này'),
    );
    const returning = 'returning id, name, slug, sort_order as "sortOrder"';
    const { rows } =
      id === null
        ? await db.query<CategoryRow>(
            `insert into categories (name, slug, sort_order) values ($1, $2, $3) ${returning}`,
            [name, slug, sortOrder],
          )
        : await db.query<CategoryRow>(
            `update categories set name = $1, slug = $2, sort_order = $3, updated_at = now() where id = $4 ${returning}`,
            [name, slug, sortOrder, id],
          );
    return { ...rows[0], modelCount: 0 };
  });
}

export async function deleteCategory(id: number): Promise<void> {
  await withDb(async (db) => {
    const { rows } = await db.query('select 1 from product_models where category_id = $1 and deleted_at is null limit 1', [id]);
    if (rows.length > 0) {
      throw conflict('CATEGORY_IN_USE', 'Còn sản phẩm đang thuộc danh mục này. Chuyển chúng đi trước đã.');
    }
    await db.query('delete from categories where id = $1', [id]);
  });
}

// ---- Model sản phẩm ----

const MODEL_VIEW = `
  select m.id, m.name, m.slug, m.description, m.specs,
         c.id as "categoryId", c.name as "categoryName", b.id as "brandId", b.name as "brandName",
         m.is_unique as "unique", m.stock_quantity as "stockQuantity", m.list_price_vnd as "listPriceVnd",
         (select count(*) from items i where i.product_model_id = m.id and i.deleted_at is null) as "itemCount"
    from product_models m join categories c on c.id = m.category_id left join brands b on b.id = m.brand_id`;

export function modelRows(): Promise<ModelView[]> {
  return withDb(async (db) => {
    const { rows } = await db.query<ModelView>(`${MODEL_VIEW} where m.deleted_at is null order by m.name`);
    return rows;
  });
}

export async function saveModel(id: number | null, body: unknown): Promise<ModelView> {
  const r = new BodyReader(body);
  const categoryId = r.requiredInteger('categoryId', 1, 'Chọn danh mục.');
  const brandId = r.integer('brandId', 1, 'Hãng không hợp lệ.');
  const name = r.requiredText('name', 'Tên model không được để trống.');
  const wanted = r.text('slug');
  const description = r.text('description');
  const specs = r.stringMap('specs');
  const unique = r.boolean('unique');
  const stock = r.integer('stockQuantity', 0, 'Số lượng tồn không được âm.', INT_MAX);
  const listPrice = r.integer('listPriceVnd', 0, 'Giá không được âm.');
  r.done();
  if (!unique && stock === null) throw badRequest('STOCK_REQUIRED', 'Phụ kiện phải có số lượng tồn.');

  return withTransaction(async (db) => {
    const current = await currentSlug(db, 'product_models', id, 'model này');
    const { rows: category } = await db.query('select 1 from categories where id = $1', [categoryId]);
    if (category.length === 0) throw badRequest('CATEGORY_NOT_FOUND', 'Danh mục không tồn tại.');
    if (brandId !== null) {
      const { rows: brand } = await db.query('select 1 from brands where id = $1', [brandId]);
      if (brand.length === 0) throw badRequest('BRAND_NOT_FOUND', 'Hãng không tồn tại.');
    }

    const slug = await freeSlug(db, 'product_models', slugOf(wanted ?? name), current);
    // Đàn thì từng cây một dòng trong `items`, ở đây không giữ tồn kho.
    const values = [
      categoryId, brandId, name, slug, description, JSON.stringify(specs), unique,
      unique ? null : stock, unique ? null : listPrice,
    ];
    const columns = 'category_id, brand_id, name, slug, description, specs, is_unique, stock_quantity, list_price_vnd';
    const params = values.map((_, i) => `$${i + 1}`).join(', ');
    const { rows } =
      id === null
        ? await db.query<{ id: number }>(`insert into product_models (${columns}) values (${params}) returning id`, values)
        : await db.query<{ id: number }>(
            `update product_models set (${columns}, updated_at) = (${params}, now()) where id = $10 returning id`,
            [...values, id],
          );
    const { rows: saved } = await db.query<ModelView>(`${MODEL_VIEW} where m.id = $1`, [rows[0].id]);
    return saved[0];
  });
}

export async function deleteModel(id: number): Promise<void> {
  await withTransaction(async (db) => {
    await currentSlug(db, 'product_models', id, 'model này');
    const { rows } = await db.query('select 1 from items where product_model_id = $1 and deleted_at is null limit 1', [id]);
    if (rows.length > 0) {
      throw conflict('MODEL_IN_USE', 'Còn cây đàn thuộc model này. Xóa hoặc chuyển chúng trước đã.');
    }
    await db.query('update product_models set deleted_at = now(), updated_at = now() where id = $1', [id]);
  });
}
