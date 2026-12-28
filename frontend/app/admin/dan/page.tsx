'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { AdminShell } from '@/components/admin/AdminShell';
import { StatusPill } from '@/components/ui/ConditionBadge';
import { adminApi } from '@/lib/api';
import { formatVnd } from '@/lib/format';
import { readToken } from '@/lib/session';
import { STATUS_LABEL, type ItemCard, type ItemStatus } from '@/lib/types';

const STATUSES: (ItemStatus | 'ALL')[] = ['ALL', 'DRAFT', 'AVAILABLE', 'RESERVED', 'SOLD', 'RETURNED'];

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
        size: 50,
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

  async function publish(item: ItemCard) {
    const token = readToken();
    if (!token) return;
    try {
      await adminApi.changeStatus(token, item.id, 'AVAILABLE');
      load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không đổi được trạng thái.');
    }
  }

  return (
    <AdminShell
      title="Kho đàn & gear"
      subtitle={`${total} cây trong kho`}
      actions={
        <Link href="/admin/dan/moi" className="btn btn-sm">
          Thêm sản phẩm
        </Link>
      }
    >
      <div className="admin-filters">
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
        <input
          className="input"
          placeholder="Tìm theo tên, SKU, serial…"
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
          <span>Đổi bộ lọc hoặc thêm cây mới.</span>
        </div>
      ) : (
        <div className="table-wrap">
        <table className="data-table stock-table">
          <thead>
            <tr>
              <th>Ảnh</th>
              <th>Tên</th>
              <th className="wide-only">Hãng</th>
              <th>Giá</th>
              <th>Trạng thái</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {items.map((item) => (
              <tr key={item.id}>
                <td>
                  <div className="thumb">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={item.mainPhotoUrl ?? '/media/placeholder/item.webp'} alt="" />
                  </div>
                </td>
                <td>
                  <Link href={`/admin/dan/${item.id}`}>{item.title}</Link>
                  <div className="field-hint">{item.sku}</div>
                </td>
                <td className="wide-only">{item.brandName ?? '—'}</td>
                <td style={{ fontWeight: 600, whiteSpace: 'nowrap' }}>{formatVnd(item.priceVnd)}</td>
                <td>
                  <StatusPill status={item.status} />
                </td>
                <td className="actions">
                  {item.status === 'DRAFT' && (
                    <button
                      type="button"
                      className="pill"
                      onClick={() => publish(item)}
                    >
                      Lên kệ
                    </button>
                  )}
                  <Link href={`/admin/dan/${item.id}`} className="link">
                    Sửa
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        </div>
      )}
    </AdminShell>
  );
}
