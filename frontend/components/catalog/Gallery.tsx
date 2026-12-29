'use client';

import { useRef, useState } from 'react';
import { IconArrowRight, IconCamera } from '@/components/ui/Icons';
import type { PhotoView } from '@/lib/types';

/** Ảnh lớn, bấm mũi tên hoặc vuốt để xem tiếp, và hàng ảnh nhỏ bên dưới. */
export function Gallery({
  photos,
  title,
  serialNo,
}: {
  photos: PhotoView[];
  title: string;
  serialNo?: string | null;
}) {
  const [active, setActive] = useState(0);
  const strip = useRef<HTMLDivElement>(null);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const current = photos[active];
  const many = photos.length > 1;

  /** Tới ảnh cuối thì quay lại ảnh đầu. */
  const show = (index: number) => {
    const next = (index + photos.length) % photos.length;
    setActive(next);
    const thumb = strip.current?.children[next] as HTMLElement | undefined;
    if (thumb && strip.current) {
      strip.current.scrollTo({
        left: thumb.offsetLeft - (strip.current.clientWidth - thumb.clientWidth) / 2,
        behavior: 'smooth',
      });
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 13 }}>
      <div className="gallery-photo">
        <div
          className="media gallery-main"
          style={{ border: '1px solid var(--color-line)', borderRadius: 'var(--radius-md)', position: 'relative' }}
          onTouchStart={(e) => {
            touch.current = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
          }}
          onTouchEnd={(e) => {
            const from = touch.current;
            touch.current = null;
            if (!from || !many) return;
            const dx = e.changedTouches[0].clientX - from.x;
            const dy = e.changedTouches[0].clientY - from.y;
            // Vuốt dọc là cuộn trang, không phải đổi ảnh.
            if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.5) show(active + (dx < 0 ? 1 : -1));
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={current?.url ?? '/media/placeholder/main-1.webp'}
            alt={current?.altText ?? `${title} — ảnh chụp tại shop`}
            style={{ objectFit: 'contain', background: 'var(--color-paper)' }}
          />
          {many && (
            <>
              <button
                type="button"
                className="gallery-arrow gallery-prev"
                onClick={() => show(active - 1)}
                aria-label="Ảnh trước"
              >
                <IconArrowRight size={18} />
              </button>
              <button
                type="button"
                className="gallery-arrow gallery-next"
                onClick={() => show(active + 1)}
                aria-label="Ảnh sau"
              >
                <IconArrowRight size={18} />
              </button>
              <span className="gallery-count" aria-live="polite">
                {active + 1}/{photos.length}
              </span>
            </>
          )}
        </div>
        {serialNo && (
          <div className="gallery-serial">
            <IconCamera size={14} />
            Serial {serialNo} · đúng cây bạn sẽ nhận
          </div>
        )}
      </div>

      {many && (
        <div className="gallery-strip" ref={strip} style={{ position: 'relative' }}>
          {photos.map((photo, i) => (
            <button
              key={photo.id}
              type="button"
              onClick={() => show(i)}
              aria-label={`Xem ảnh ${i + 1}`}
              aria-pressed={i === active}
              className="media"
              style={{
                height: 84,
                padding: 0,
                cursor: 'pointer',
                border: i === active ? '1.5px solid var(--color-green)' : '1px solid var(--color-line)',
                borderRadius: 'var(--radius)',
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photo.url} alt="" loading="lazy" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
