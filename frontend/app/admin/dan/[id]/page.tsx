'use client';

import Link from 'next/link';
import { useParams, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { AdminShell } from '@/components/admin/AdminShell';
import { InspectionForm } from '@/components/admin/InspectionForm';
import { ItemForm } from '@/components/admin/ItemForm';
import { StatusPill } from '@/components/ui/ConditionBadge';
import { adminApi } from '@/lib/api';
import { readToken } from '@/lib/session';
import type { ItemDetail } from '@/lib/types';

function EditItem() {
  const params = useParams<{ id: string }>();
  const search = useSearchParams();
  const [item, setItem] = useState<ItemDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  /** Tăng sau mỗi lần lưu: form nạp lại theo đúng dữ liệu máy chủ trả về. */
  const [saves, setSaves] = useState(0);

  useEffect(() => {
    const token = readToken();
    if (!token) return;
    adminApi
      .item(token, Number(params.id))
      .then(setItem)
      .catch((err) => setError(err instanceof Error ? err.message : 'Không tải được cây đàn.'));
  }, [params.id]);

  if (error) {
    return (
      <AdminShell title="Sửa cây đàn">
        <div className="notice">{error}</div>
      </AdminShell>
    );
  }

  if (!item) {
    return (
      <AdminShell title="Sửa cây đàn">
        <div className="skeleton" style={{ height: 480 }} />
      </AdminShell>
    );
  }

  return (
    <AdminShell
      title={item.card.title}
      subtitle={`Mã ${item.card.sku}`}
      actions={
        <>
          <StatusPill status={item.card.status} />
          {item.card.status !== 'DRAFT' && (
            <Link href={`/dan/${item.card.slug}`} className="btn btn-alt btn-sm" target="_blank">
              Xem trang khách ↗
            </Link>
          )}
          <Link href="/admin/dan" className="btn btn-alt btn-sm">
            ← Về kho
          </Link>
        </>
      }
    >
      {(saves > 0 || search.get('saved')) && (
        <div className="notice notice-ok saved-notice" role="status">
          <b>
            {item.card.status === 'DRAFT'
              ? 'Đã lưu nháp, khách chưa thấy.'
              : 'Đã lưu. Trang chủ cập nhật sau khoảng một phút.'}
          </b>
          <Link href="/admin/dan/moi">+ Thêm sản phẩm khác</Link>
        </div>
      )}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-6)' }}>
        <ItemForm
          key={saves}
          existing={item}
          onSaved={(saved) => {
            setItem(saved);
            setSaves((n) => n + 1);
            window.scrollTo({ top: 0 });
          }}
        />
        <InspectionForm item={item} onSaved={setItem} />
      </div>
    </AdminShell>
  );
}

export default function EditItemPage() {
  return (
    <Suspense fallback={<div className="skeleton" style={{ height: '100vh' }} />}>
      <EditItem />
    </Suspense>
  );
}
