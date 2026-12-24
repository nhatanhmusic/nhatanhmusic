import type { SettingView } from '@/lib/types';
import { withDb, withTransaction, type Db } from './db';
import { badRequest, notFound } from './errors';

/** Nội dung tĩnh của web: mỗi dòng trong `site_settings` là một khối. */

export async function settingValues(db: Db): Promise<Record<string, unknown>> {
  const { rows } = await db.query<{ key: string; value: unknown }>('select key, value from site_settings');
  return Object.fromEntries(rows.map((r) => [r.key, r.value]));
}

const VIEW = 'key, value, label, description, sort_order as "sortOrder", updated_at as "updatedAt"';

export function settingRows(): Promise<SettingView[]> {
  return withDb(async (db) => {
    const { rows } = await db.query<SettingView>(`select ${VIEW} from site_settings order by sort_order, key`);
    return rows;
  });
}

export async function saveSetting(key: string, body: unknown): Promise<SettingView> {
  const value = (body as { value?: unknown } | null)?.value;
  return withTransaction(async (db) => {
    const { rows } = await db.query<{ value: unknown; label: string }>(
      'select value, label from site_settings where key = $1 for update',
      [key],
    );
    const setting = rows[0];
    if (!setting) throw notFound(`khối nội dung "${key}"`);
    if (value === undefined || value === null) throw badRequest('EMPTY_VALUE', 'Nội dung không được để trống.');
    // Đổi hình dạng (danh sách <-> đối tượng) là dấu hiệu gọi nhầm khối.
    if (typeof value !== 'object' || Array.isArray(value) !== Array.isArray(setting.value)) {
      throw badRequest('SHAPE_MISMATCH', `Kiểu dữ liệu không khớp với khối "${setting.label}".`);
    }
    const { rows: saved } = await db.query<SettingView>(
      `update site_settings set value = $2::jsonb, updated_at = now() where key = $1 returning ${VIEW}`,
      [key, JSON.stringify(value)],
    );
    return saved[0];
  });
}
