'use client';

import { useState } from 'react';

type Props = {
  href: string;
  /** Câu chép sẵn để khách dán vào khung chat. */
  message: string;
  className?: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
};

/**
 * Mở Zalo của shop trong tab mới. Link zalo.me không điền sẵn được tin nhắn, nên
 * chép câu hỏi vào bộ nhớ tạm: khách chỉ việc dán, chủ shop biết ngay hỏi cây nào.
 *
 * Là thẻ <a> thật nên JavaScript hỏng hay trình duyệt chặn chép thì vẫn mở được Zalo.
 */
export function ZaloButton({ href, message, className = 'btn', style, children }: Props) {
  const [copied, setCopied] = useState(false);

  return (
    <>
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        className={className}
        style={style}
        onClick={() => {
          navigator.clipboard?.writeText(message).then(
            () => setCopied(true),
            () => setCopied(false),
          );
        }}
      >
        {children}
      </a>
      <span role="status" className="field-hint" hidden={!copied}>
        Đã chép sẵn tin nhắn. Dán vào khung chat Zalo rồi gửi cho shop.
      </span>
    </>
  );
}
