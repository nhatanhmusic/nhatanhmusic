import type { Db } from './db';
import { badRequest } from './errors';

/** URL sạch: bỏ dấu tiếng Việt, thường hóa, nối bằng dấu gạch ngang. */
export function slugOf(input: string | null | undefined): string {
  return (input ?? '')
    .replace(/Đ/g, 'D')
    .replace(/đ/g, 'd')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]+/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

type SlugTable = 'brands' | 'categories' | 'product_models' | 'items';

/** Trùng thì thêm số đếm ở đuôi. Giữ nguyên slug đang dùng nếu không đổi. */
export async function freeSlug(db: Db, table: SlugTable, base: string, current: string | null): Promise<string> {
  if (!base) throw badRequest('EMPTY_SLUG', 'Không sinh được đường dẫn từ tên này.');
  if (base === current) return base;

  const { rows } = await db.query<{ slug: string }>(
    `select slug from ${table} where slug = $1 or slug like $2`,
    [base, `${base}-%`],
  );
  const taken = new Set(rows.map((r) => r.slug));
  let candidate = base;
  for (let n = 2; taken.has(candidate); n++) candidate = `${base}-${n}`;
  return candidate;
}
