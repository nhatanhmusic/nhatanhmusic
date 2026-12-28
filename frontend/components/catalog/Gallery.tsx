'use client';

import { useState } from 'react';
import type { PhotoView } from '@/lib/types';

/** Ảnh lớn và các góc bên dưới, bấm góc nào thì phóng góc đó. */
export function Gallery({ photos, title, serialNo }: { photos: PhotoView[]; title: string; serialNo?: string | null }) {
  const [active, setActive] = useState(0);
  const current = photos[active];

  return (
    <div className="gallery">
      <div className="gallery-main">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={current?.url ?? '/media/placeholder/item.webp'}
          alt={current?.altText ?? `${title}, ảnh chụp tại shop`}
        />
        {serialNo && <span className="tag tag-dark">Serial {serialNo}, đúng cây bạn sẽ nhận</span>}
      </div>

      {photos.length > 1 && (
        <div className="gallery-thumbs">
          {photos.map((photo, i) => (
            <button
              key={photo.id}
              type="button"
              onClick={() => setActive(i)}
              aria-label={`Xem ảnh ${i + 1}: ${photo.kindLabel}`}
              aria-pressed={i === active}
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
