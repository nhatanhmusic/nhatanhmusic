'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { AdminShell } from '@/components/admin/AdminShell';
import { StatusPill } from '@/components/ui/ConditionBadge';
import { adminApi } from '@/lib/api';
import { formatDate, formatVnd } from '@/lib/format';
import { readToken } from '@/lib/session';
import type { ItemCard, ItemStatus } from '@/lib/types';

type Counts = Record<ItemStatus, number>;

const EMPTY: Counts = { DRAFT: 0, AVAILABLE: 0, RESERVED: 0, SOLD: 0, RETURNED: 0 };

export default function AdminOverviewPage() {
  const [counts, setCounts] = useState<Counts>(EMPTY);
  const [recent, setRecent] = useState<ItemCard[]>([]);
  const [stockValue, setStockValue] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = readToken();
    if (!token) return;

    (async () => {
      try {
        // Lấy toàn bộ để đếm — kho ở quy mô này còn nhỏ.
        // Khi kho lớn lên thì thay bằng /admin/reports (Giai đoạn 6).
        const all = await adminApi.items(token, { size: 60, sort: 'newest' });
        const next = { ...EMPTY };
        let value = 0;
        for (const item of all.content) {
          next[item.status] += 1;
          if (item.status === 'AVAILABLE' || item.status === 'RESERVED') value += item.priceVnd;
        }
        setCounts(next);
        setStockValue(value);
        setRecent(all.content.slice(0, 8));
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Không tải được dữ liệu.');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const today = new Intl.DateTimeFormat('vi-VN', {
    weekday: 'long',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(new Date());

  return (
    <AdminShell
      title="Tổng quan"
      subtitle={today}
      actions={
        <Link href="/admin/dan/moi" className="btn btn-sm">
          Thêm sản phẩm
        </Link>
      }
    >
      {error && <div className="notice" style={{ marginBottom: 'var(--sp-5)' }}>{error}</div>}

      <div className="admin-stats">
        {[
          ['Đang bán', counts.AVAILABLE],
          ['Đang giữ chỗ', counts.RESERVED],
          ['Nháp, khách chưa thấy', counts.DRAFT],
          ['Tổng giá hàng đang có', formatVnd(stockValue)],
        ].map(([label, value]) => (
          <div className="card" key={label}>
            <b>{loading ? '…' : value}</b>
            <span>{label}</span>
          </div>
        ))}
      </div>

      <div className="admin-head">
        <h2>Vừa cập nhật</h2>
        <Link href="/admin/dan" className="link">
          Toàn bộ kho
        </Link>
      </div>

      {loading ? (
        <div className="skeleton" style={{ height: 280 }} />
      ) : recent.length === 0 ? (
        <div className="empty">
          <b>Kho còn trống.</b>
          <span>
            Chọn ảnh, điền tên, hãng, giá rồi bấm đăng.
          </span>
          <Link href="/admin/dan/moi" className="btn btn-sm">
            Thêm sản phẩm
          </Link>
        </div>
      ) : (
        <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Tên</th>
              <th className="wide-only">Hãng</th>
              <th>Giá</th>
              <th>Trạng thái</th>
              <th className="wide-only">Lên kệ</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {recent.map((item) => (
              <tr key={item.id}>
                <td>
                  <Link href={`/admin/dan/${item.id}`}>{item.title}</Link>
                </td>
                <td className="wide-only">{item.brandName ?? '—'}</td>
                <td style={{ fontWeight: 600 }}>{formatVnd(item.priceVnd)}</td>
                <td>
                  <StatusPill status={item.status} />
                </td>
                <td className="muted wide-only">{formatDate(item.publishedAt)}</td>
                <td className="actions">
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
