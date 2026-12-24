'use client';

/** Hiện khi không đọc được database. Nội dung cố tình không phụ thuộc dữ liệu nào. */
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="container" style={{ padding: '80px var(--container-pad)' }}>
      <div className="card" style={{ maxWidth: 560, margin: '0 auto', padding: 40, display: 'grid', gap: 16 }}>
        <h1 style={{ fontSize: 'var(--h1-page)', fontWeight: 700 }}>Trang chưa tải được</h1>
        <p style={{ color: 'var(--color-muted)' }}>
          Web đang không đọc được dữ liệu. Thử lại sau ít phút, hoặc nhắn thẳng cho shop.
        </p>
        <button type="button" className="btn" style={{ justifySelf: 'start' }} onClick={reset}>
          Tải lại
        </button>
      </div>
    </div>
  );
}
