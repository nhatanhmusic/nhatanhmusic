'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { AdminShell } from '@/components/admin/AdminShell';
import { StatusPill } from '@/components/ui/StatusPill';
import { adminApi } from '@/lib/api';
import { formatVnd } from '@/lib/format';
import { readToken } from '@/lib/session';
import { STATUS_LABEL, type ItemCard, type ItemStatus } from '@/lib/types';

const STATUSES: (ItemStatus | 'ALL')[] = ['ALL', 'AVAILABLE', 'DRAFT', 'RESERVED', 'SOLD'];

const PAGE_SIZE = 50;

export default function AdminInventoryPage() {
  const [status, setStatus] = useState<ItemStatus | 'ALL'>('ALL');
  const [q, setQ] = useState('');
  const [items, setItems] = useState<ItemCard[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const token = readToken();
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const res = await adminApi.items(token, {
        status: status === 'ALL' ? undefined : status,
        q: q || undefined,
        size: PAGE_SIZE,
        sort: 'newest',
      });
      setItems(res.content);
      setTotal(res.totalElements);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không tải được kho.');
    } finally {
      setLoading(false);
    }
  }, [status, q]);

  useEffect(() => {
    load();
  }, [load]);

  async function loadMore() {
    const token = readToken();
    if (!token) return;
    try {
      const res = await adminApi.items(token, {
        status: status === 'ALL' ? undefined : status,
        q: q || undefined,
        size: PAGE_SIZE,
        page: Math.floor(items.length / PAGE_SIZE),
        sort: 'newest',
      });
      setItems((shown) => [...shown, ...res.content.filter((item) => !shown.some((s) => s.id === item.id))]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không tải được kho.');
    }
  }

  async function changeStatus(item: ItemCard, to: ItemStatus) {
    const token = readToken();
    if (!token) return;
    try {
      await adminApi.changeStatus(token, item.id, to);
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không đổi được trạng thái.');
    }
  }

  async function sellOne(item: ItemCard) {
    const token = readToken();
    if (!token) return;
    const question =
      item.quantity > 1
        ? `Đã bán 1 cây "${item.title}"? Trong kho sẽ còn ${item.quantity - 1} cây${item.status === 'RESERVED' ? ', hiện lại trên web' : ''}.`
        : `Đánh dấu "${item.title}" đã bán? Cây này sẽ không còn trong danh sách trên web.`;
    if (!confirm(question)) return;
    try {
      await adminApi.sellOne(token, item.id);
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không ghi được là đã bán.');
    }
  }

  return (
    <AdminShell
      title="Kho đàn"
      subtitle={status === 'ALL' && !q ? `${total} mẫu trong kho` : `${total} mẫu khớp`}
      actions={
        <Link href="/admin/dan/moi" className="btn btn-sm">
          + Thêm sản phẩm
        </Link>
      }
    >
      <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap', paddingBottom: 'var(--sp-5)' }}>
        {STATUSES.map((s) => (
          <button
            key={s}
            type="button"
            className={`pill${status === s ? ' pill-on' : ''}`}
            onClick={() => setStatus(s)}
            aria-pressed={status === s}
          >
            {s === 'ALL' ? 'Tất cả' : STATUS_LABEL[s]}
          </button>
        ))}
        <div style={{ flexGrow: 1 }} />
        <input
          className="input"
          style={{ width: 260, height: 42 }}
          placeholder="Tìm theo tên, mã, số serial…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          aria-label="Tìm trong kho"
        />
      </div>

      {error && <div className="notice" style={{ marginBottom: 'var(--sp-4)' }}>{error}</div>}

      {loading ? (
        <div className="skeleton" style={{ height: 320 }} />
      ) : items.length === 0 ? (
        <div className="empty">
          <b>Không có cây nào khớp.</b>
          <span style={{ color: 'var(--color-muted)' }}>Đổi bộ lọc hoặc thêm cây mới.</span>
        </div>
      ) : (
        <div style={{ overflowX: 'auto' }}>
        <table className="data-table stock-table">
          <thead>
            <tr>
              <th>Ảnh</th>
              <th>Tên</th>
              <th>Hãng</th>
              <th>Giá</th>
              <th>Trạng thái</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id}>
                <td>
                  <div className="media" style={{ width: 56, height: 56, borderRadius: 'var(--radius)' }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={item.mainPhotoUrl ?? '/media/placeholder/main-1.webp'} alt="" />
                  </div>
                </td>
                <td>
                  <Link href={`/admin/dan/${item.id}`}>{item.title}</Link>
                  <div className="field-hint">
                    {item.sku} · Số lượng {item.status === 'SOLD' ? 0 : item.quantity}
                  </div>
                </td>
                <td style={{ whiteSpace: 'nowrap' }}>{item.brandName ?? '—'}</td>
                <td style={{ fontWeight: 600, whiteSpace: 'nowrap' }}>{formatVnd(item.priceVnd)}</td>
                <td>
                  <StatusPill status={item.status} />
                </td>
                <td className="actions">
                  {item.status === 'DRAFT' && (
                    <button
                      type="button"
                      className="pill"
                      style={{ marginRight: 8 }}
                      onClick={() => changeStatus(item, 'AVAILABLE')}
                    >
                      Đăng lên web
                    </button>
                  )}
                  {(item.status === 'AVAILABLE' || item.status === 'RESERVED') && (
                    <button
                      type="button"
                      className="pill"
                      style={{ marginRight: 8 }}
                      onClick={() => sellOne(item)}
                    >
                      {item.quantity > 1 ? 'Bán 1 cây' : 'Đánh dấu đã bán'}
                    </button>
                  )}
                  <Link href={`/admin/dan/${item.id}`} className="pill">
                    Sửa
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {items.length < total && (
          <div style={{ display: 'flex', justifyContent: 'center', paddingTop: 'var(--sp-5)' }}>
            <button type="button" className="btn btn-alt btn-sm" onClick={loadMore}>
              Xem thêm {total - items.length} mẫu
            </button>
          </div>
        )}
        </div>
      )}
    </AdminShell>
  );
}
