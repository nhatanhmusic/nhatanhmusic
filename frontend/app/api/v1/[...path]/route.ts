import { changeItemStatus, deleteInspection, deleteItem, modelOptions, saveInspection, saveItem } from '@/lib/server/admin-items';
import {
  brandRows,
  categoryRows,
  deleteBrand,
  deleteCategory,
  deleteModel,
  modelRows,
  saveBrand,
  saveCategory,
  saveModel,
} from '@/lib/server/admin-taxonomy';
import { changePassword, login, requireSession, requireStaff } from '@/lib/server/auth';
import { findItem, searchItems } from '@/lib/server/catalog';
import { withDb } from '@/lib/server/db';
import { ApiError, fromDatabase, notFound } from '@/lib/server/errors';
import { INSPECTION_POINTS } from '@/lib/server/inspection-template';
import { mediaStatus, presignPhoto, type PresignInput } from '@/lib/server/media';
import { saveSetting, settingRows } from '@/lib/server/site-settings';
import { GRADE_LABEL, STATUS_LABEL, type ConditionGrade, type ItemStatus } from '@/lib/types';

/**
 * API cho trang quản trị, gom một chỗ để nhìn vào thấy ngay có những đường nào.
 * Trang khách không gọi qua đây mà đọc thẳng database (lib/server/public.ts).
 *
 * Mọi đường /admin/* đều qua requireStaff ở `handle`, không khai báo lẻ từng route
 * để không ai thêm route mới mà quên chặn.
 */
export const dynamic = 'force-dynamic';

interface Context {
  request: Request;
  /** Phần `:id` hoặc `:key` trên đường dẫn. */
  param: string;
  id: () => number;
  body: () => Promise<unknown>;
}

type Handler = (c: Context) => Promise<unknown> | unknown;

const ROUTES: Record<string, Handler> = {
  'POST auth/login': async (c) => login(await c.body()),
  'POST auth/change-password': async (c) => changePassword(await requireSession(c.request), await c.body()),

  'GET admin/items': (c) => {
    const sp = new URL(c.request.url).searchParams;
    const status = sp.get('status') ?? '';
    return withDb((db) =>
      searchItems(db, {
        status: Object.hasOwn(STATUS_LABEL, status) ? (status as ItemStatus) : undefined,
        category: sp.get('category') ?? undefined,
        brand: sp.getAll('brand'),
        grade: sp.getAll('grade').filter((g): g is ConditionGrade => Object.hasOwn(GRADE_LABEL, g)),
        q: sp.get('q') ?? undefined,
        sort: sp.get('sort') ?? undefined,
        page: Number(sp.get('page') ?? 0),
        size: Number(sp.get('size') ?? 20),
      }),
    );
  },
  'POST admin/items': async (c) => saveItem(null, await c.body()),
  'GET admin/items/:id': async (c) => {
    const item = await withDb((db) => findItem(db, { id: c.id() }));
    if (!item) throw notFound('cây đàn này');
    return item;
  },
  'PUT admin/items/:id': async (c) => saveItem(c.id(), await c.body()),
  'DELETE admin/items/:id': (c) => deleteItem(c.id()),
  'PUT admin/items/:id/status': async (c) => changeItemStatus(c.id(), await c.body()),
  'PUT admin/items/:id/inspection': async (c) => saveInspection(c.id(), await c.body()),
  'DELETE admin/items/:id/inspection': (c) => deleteInspection(c.id()),
  'POST admin/items/:id/photos/presign': async (c) => presignPhoto(c.id(), ((await c.body()) ?? {}) as PresignInput),
  'GET admin/inspection-template': () => INSPECTION_POINTS,
  'GET admin/media/status': () => mediaStatus(),

  'GET admin/product-models': () => modelOptions(),
  'GET admin/models': () => modelRows(),
  'POST admin/models': async (c) => saveModel(null, await c.body()),
  'PUT admin/models/:id': async (c) => saveModel(c.id(), await c.body()),
  'DELETE admin/models/:id': (c) => deleteModel(c.id()),

  'GET admin/brands': () => brandRows(),
  'POST admin/brands': async (c) => saveBrand(null, await c.body()),
  'PUT admin/brands/:id': async (c) => saveBrand(c.id(), await c.body()),
  'DELETE admin/brands/:id': (c) => deleteBrand(c.id()),

  'GET admin/categories': () => categoryRows(),
  'POST admin/categories': async (c) => saveCategory(null, await c.body()),
  'PUT admin/categories/:id': async (c) => saveCategory(c.id(), await c.body()),
  'DELETE admin/categories/:id': (c) => deleteCategory(c.id()),

  'GET admin/settings': () => settingRows(),
  'PUT admin/settings/:id': async (c) => saveSetting(c.param, await c.body()),
};

/** admin/items/12/status -> route "admin/items/:id/status", param "12". */
function match(method: string, path: string[]): { handler: Handler; param: string } | null {
  const exact = ROUTES[`${method} ${path.join('/')}`];
  if (exact) return { handler: exact, param: '' };
  const handler = path.length >= 3 && ROUTES[`${method} ${[...path.slice(0, 2), ':id', ...path.slice(3)].join('/')}`];
  return handler ? { handler, param: path[2] } : null;
}

async function handle(request: Request, { params }: { params: Promise<{ path: string[] }> }): Promise<Response> {
  const { path } = await params;
  try {
    if (path[0] === 'admin') await requireStaff(request);

    const route = match(request.method, path);
    if (!route) throw notFound('đường dẫn này');

    const result = await route.handler({
      request,
      param: route.param,
      id: () => {
        const id = Number(route.param);
        if (!Number.isSafeInteger(id) || id < 1) throw notFound('mục này');
        return id;
      },
      body: async () => {
        try {
          return await request.json();
        } catch {
          throw new ApiError(400, 'BAD_BODY', 'Dữ liệu gửi lên chưa đúng dạng.');
        }
      },
    });
    if (result === undefined) return new Response(null, { status: 204 });

    const created = request.method === 'POST' && path[0] === 'admin' && path.length === 2;
    return Response.json(result, { status: created ? 201 : 200, headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    const known = err instanceof ApiError ? err : fromDatabase(err);
    if (known) {
      return Response.json(
        { code: known.code, message: known.message, fields: known.fields },
        { status: known.status, headers: { 'Cache-Control': 'no-store' } },
      );
    }
    console.error(`${request.method} /api/v1/${path.join('/')}`, err);
    return Response.json({ code: 'INTERNAL_ERROR', message: 'Có lỗi ở phía máy chủ.' }, { status: 500 });
  }
}

export { handle as GET, handle as POST, handle as PUT, handle as DELETE };
