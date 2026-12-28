'use client';

/** Hiện khi không đọc được database. Nội dung cố tình không phụ thuộc dữ liệu nào. */
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="container info">
      <h1>Trang chưa tải được</h1>
      <div>
        <p>Web đang không đọc được dữ liệu. Thử lại sau ít phút, hoặc nhắn thẳng cho shop.</p>
        <div className="btn-row">
          <button type="button" className="btn" onClick={reset}>
            Tải lại
          </button>
        </div>
      </div>
    </div>
  );
}
