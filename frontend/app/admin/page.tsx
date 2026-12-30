'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { AdminShell } from '@/components/admin/AdminShell';
import { StatusPill } from '@/components/ui/StatusPill';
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
        // Lấy hết các trang để đếm đủ, mỗi trang tối đa 60 cây.
        const first = await adminApi.items(token, { size: 60, sort: 'newest' });
        const rest = await Promise.all(
          Array.from({ length: Math.max(0, first.totalPages - 1) }, (_, i) =>
            adminApi.items(token, { size: 60, sort: 'newest', page: i + 1 }),
          ),
        );
        const all = [first, ...rest].flatMap((r) => r.content);
        const next = { ...EMPTY };
        let value = 0;
        for (const item of all) {
          next[item.status] += item.quantity;
          if (item.status === 'AVAILABLE' || item.status === 'RESERVED') value += item.priceVnd * item.quantity;
        }
        setCounts(next);
        setStockValue(value);
        setRecent(all.slice(0, 8));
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
          + Thêm sản phẩm
        </Link>
      }
    >
      {error && <div className="notice" style={{ marginBottom: 'var(--sp-5)' }}>{error}</div>}

      <div className="grid-4 kpi-grid" style={{ marginBottom: 'var(--sp-6)' }}>
        {[
          ['Đang bán', counts.AVAILABLE, 'cây đang hiện trên web'],
          ['Đang giữ chỗ', counts.RESERVED, 'chờ khách chốt'],
          ['Bản nháp', counts.DRAFT, 'khách chưa thấy'],
          ['Giá trị hàng tồn', formatVnd(stockValue), 'tổng giá đang bán + giữ chỗ'],
        ].map(([label, value, hint]) => (
          <div className="kpi-tile" key={String(label)}>
            <span
              style={{
                fontSize: 12,
                letterSpacing: '.1em',
                textTransform: 'uppercase',
                fontWeight: 600,
                color: 'var(--color-muted-2)',
              }}
            >
              {label}
            </span>
            <span className="kpi-value">{loading ? '…' : value}</span>
            <span className="kpi-label">{hint}</span>
          </div>
        ))}
      </div>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingBottom: 'var(--sp-3)',
        }}
      >
        <h2 style={{ fontSize: 'var(--h3)', fontWeight: 600 }}>Cây vừa cập nhật</h2>
        <Link href="/admin/dan" style={{ fontSize: 'var(--text-base)', fontWeight: 600 }}>
          Xem toàn bộ kho
        </Link>
      </div>

      {loading ? (
        <div className="skeleton" style={{ height: 280 }} />
      ) : recent.length === 0 ? (
        <div className="empty">
          <b>Kho còn trống.</b>
          <span style={{ color: 'var(--color-muted)' }}>
            Chọn ảnh, điền tên, hãng, giá rồi bấm đăng.
          </span>
          <Link href="/admin/dan/moi" className="btn btn-sm">
            Thêm sản phẩm
          </Link>
        </div>
      ) : (
        <div style={{ overflowX: 'auto' }}>
        <table className="data-table">
          <thead>
            <tr>
              <th>Tên</th>
              <th className="wide-only">Hãng</th>
              <th>Giá</th>
              <th>Trạng thái</th>
              <th className="wide-only">Ngày đăng</th>
              <th className="wide-only" />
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
                <td className="wide-only" style={{ color: 'var(--color-muted)' }}>{formatDate(item.publishedAt)}</td>
                <td className="wide-only" style={{ textAlign: 'right' }}>
                  <Link href={`/admin/dan/${item.id}`} style={{ fontWeight: 600 }}>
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
