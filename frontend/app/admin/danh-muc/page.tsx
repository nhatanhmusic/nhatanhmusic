'use client';

import { useCallback, useEffect, useState } from 'react';
import { AdminShell } from '@/components/admin/AdminShell';
import { ApiRequestError, adminApi } from '@/lib/api';
import { readToken } from '@/lib/session';
import type { BrandRow, CategoryRow } from '@/lib/types';

type Draft = { id: number | null; name: string; slug: string; sortOrder: string };

const EMPTY: Draft = { id: null, name: '', slug: '', sortOrder: '0' };

export default function TaxonomyPage() {
  const [brands, setBrands] = useState<BrandRow[]>([]);
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [brandDraft, setBrandDraft] = useState<Draft>(EMPTY);
  const [categoryDraft, setCategoryDraft] = useState<Draft>(EMPTY);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const token = readToken();
    if (!token) return;
    try {
      const [b, c] = await Promise.all([adminApi.brands(token), adminApi.categories(token)]);
      setBrands(b);
      setCategories(c);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không tải được dữ liệu.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function run(action: () => Promise<unknown>, after?: () => void) {
    setError(null);
    try {
      await action();
      after?.();
      await load();
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Thao tác không thành công.');
    }
  }

  const saveBrand = () => {
    const token = readToken();
    if (!token || !brandDraft.name.trim()) return;
    run(
      () =>
        adminApi.saveBrand(token, brandDraft.id, {
          name: brandDraft.name,
          slug: brandDraft.slug || null,
        }),
      () => setBrandDraft(EMPTY),
    );
  };

  const saveCategory = () => {
    const token = readToken();
    if (!token || !categoryDraft.name.trim()) return;
    run(
      () =>
        adminApi.saveCategory(token, categoryDraft.id, {
          name: categoryDraft.name,
          slug: categoryDraft.slug || null,
          sortOrder: Number(categoryDraft.sortOrder) || 0,
        }),
      () => setCategoryDraft(EMPTY),
    );
  };

  return (
    <AdminShell
      title="Hãng & danh mục"
      subtitle="Danh mục quyết định menu trên web, thêm ở đây là menu tự có thêm mục"
    >
      {error && <div className="notice" style={{ marginBottom: 'var(--sp-5)' }}>{error}</div>}

      {loading ? (
        <div className="skeleton" style={{ height: 360 }} />
      ) : (
        <div className="grid-2" style={{ alignItems: 'start', gap: 'var(--sp-6)' }}>
          {/* ── Danh mục ── */}
          <section className="card panel">
            <div>
              <h2>Danh mục</h2>
              <p className="field-hint">
                Thứ tự nhỏ hiện trước. Danh mục còn sản phẩm thì không xóa được.
              </p>
            </div>

            <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Tên</th>
                  <th className="wide-only">Thứ tự</th>
                  <th>Sản phẩm</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {categories.map((c) => (
                  <tr key={c.id}>
                    <td style={{ fontWeight: 600 }}>{c.name}</td>
                    <td className="wide-only">{c.sortOrder}</td>
                    <td>{c.modelCount}</td>
                    <td className="actions">
                      <button
                        type="button"
                        className="pill"
                        onClick={() =>
                          setCategoryDraft({
                            id: c.id,
                            name: c.name,
                            slug: c.slug,
                            sortOrder: String(c.sortOrder),
                          })
                        }
                      >
                        Sửa
                      </button>
                      <button
                        type="button"
                        className="pill"
                        disabled={c.modelCount > 0}
                        title={c.modelCount > 0 ? 'Còn sản phẩm thuộc danh mục này' : undefined}
                        onClick={() => {
                          const token = readToken();
                          if (token && confirm(`Xóa danh mục "${c.name}"?`)) {
                            run(() => adminApi.deleteCategory(token, c.id));
                          }
                        }}
                      >
                        Xóa
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>

            <div className="field">
              <span className="field-label">
                {categoryDraft.id ? 'Sửa danh mục' : 'Thêm danh mục mới'}
              </span>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 90px', gap: 8 }}>
                <input
                  className="input"
                  placeholder="Tên, ví dụ Ukulele"
                  value={categoryDraft.name}
                  onChange={(e) => setCategoryDraft({ ...categoryDraft, name: e.target.value })}
                />
                <input
                  className="input"
                  inputMode="numeric"
                  value={categoryDraft.sortOrder}
                  onChange={(e) => setCategoryDraft({ ...categoryDraft, sortOrder: e.target.value })}
                  aria-label="Thứ tự"
                />
              </div>
              <div className="btn-row">
                <button type="button" className="btn btn-sm" onClick={saveCategory}>
                  {categoryDraft.id ? 'Lưu' : 'Thêm'}
                </button>
                {categoryDraft.id && (
                  <button type="button" className="btn btn-alt btn-sm" onClick={() => setCategoryDraft(EMPTY)}>
                    Hủy
                  </button>
                )}
              </div>
            </div>
          </section>

          {/* ── Hãng ── */}
          <section className="card panel">
            <div>
              <h2>Hãng</h2>
              <p className="field-hint">
                Hiện ở trang chủ và bộ lọc danh sách.
              </p>
            </div>

            <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Tên</th>
                  <th>Sản phẩm</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {brands.map((b) => (
                  <tr key={b.id}>
                    <td style={{ fontWeight: 600 }}>{b.name}</td>
                    <td>{b.modelCount}</td>
                    <td className="actions">
                      <button
                        type="button"
                        className="pill"
                        onClick={() =>
                          setBrandDraft({ id: b.id, name: b.name, slug: b.slug, sortOrder: '0' })
                        }
                      >
                        Sửa
                      </button>
                      <button
                        type="button"
                        className="pill"
                        disabled={b.modelCount > 0}
                        title={b.modelCount > 0 ? 'Còn sản phẩm thuộc hãng này' : undefined}
                        onClick={() => {
                          const token = readToken();
                          if (token && confirm(`Xóa hãng "${b.name}"?`)) {
                            run(() => adminApi.deleteBrand(token, b.id));
                          }
                        }}
                      >
                        Xóa
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            </div>

            <div className="field">
              <span className="field-label">{brandDraft.id ? 'Sửa hãng' : 'Thêm hãng mới'}</span>
              <div>
                <input
                  className="input"
                  placeholder="Tên, ví dụ Martin"
                  value={brandDraft.name}
                  onChange={(e) => setBrandDraft({ ...brandDraft, name: e.target.value })}
                />
              </div>
              <div className="btn-row">
                <button type="button" className="btn btn-sm" onClick={saveBrand}>
                  {brandDraft.id ? 'Lưu' : 'Thêm'}
                </button>
                {brandDraft.id && (
                  <button type="button" className="btn btn-alt btn-sm" onClick={() => setBrandDraft(EMPTY)}>
                    Hủy
                  </button>
                )}
              </div>
            </div>
          </section>
        </div>
      )}
    </AdminShell>
  );
}
