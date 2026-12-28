'use client';

import { useEffect, useRef, useState } from 'react';
import { adminApi } from '@/lib/api';
import { DISPLAY_MAX, THUMB_MAX, extensionOf, resizeForWeb } from '@/lib/image';
import { readToken } from '@/lib/session';
import type { PhotoKind, PhotoView } from '@/lib/types';

export interface PickedPhoto {
  id: string;
  /** Ảnh xem trước: URL trên R2, hoặc blob: của file vừa chọn. */
  preview: string;
  /** Có key là đã nằm trên R2. */
  key?: string;
  file?: File;
  kind: PhotoKind;
  altText: string | null;
  /** Trình duyệt không mở được file này (thường là HEIC). */
  broken?: boolean;
}

export const fromSaved = (photos: PhotoView[]): PickedPhoto[] =>
  photos.map((p) => ({ id: `saved-${p.id}`, preview: p.url, key: p.key, kind: p.kind, altText: p.altText ?? null }));

/**
 * Thu nhỏ trong trình duyệt rồi PUT thẳng lên R2 qua URL đã ký; ảnh không đi qua
 * máy chủ web. Mỗi ảnh có ba bản: hiển thị 1600px, nhỏ 600px, và bản gốc.
 */
export async function uploadPhoto(token: string, itemId: number, file: File): Promise<string> {
  const [display, thumb] = await Promise.all([resizeForWeb(file, DISPLAY_MAX), resizeForWeb(file, THUMB_MAX, 0.8)]);
  // Số thứ tự không bao giờ lặp lại: ảnh được cache vĩnh viễn theo tên.
  const index = Date.now();

  async function put(variant: 'display' | 'thumb' | 'original', body: Blob, contentType: string) {
    const signed = await adminApi.presign(token, itemId, {
      kind: 'photo',
      index,
      variant,
      contentType,
      extension: variant === 'original' ? extensionOf(file) : undefined,
    });
    // Gửi đúng bộ header đã ký, thiếu một cái là R2 từ chối.
    const res = await fetch(signed.uploadUrl, { method: 'PUT', body, headers: signed.headers }).catch(() => null);
    if (!res?.ok) throw new Error(`Kho ảnh chưa nhận "${file.name}"${res ? ` (lỗi ${res.status})` : ''}.`);
    return signed.key;
  }

  const [key] = await Promise.all([
    put('display', display, display.type),
    put('thumb', thumb, thumb.type),
    put('original', file, file.type || 'image/jpeg'),
  ]);
  return key;
}

export function PhotoPicker({
  photos,
  onChange,
  disabled,
}: {
  photos: PickedPhoto[];
  onChange: (update: (photos: PickedPhoto[]) => PickedPhoto[]) => void;
  disabled?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const previews = useRef<string[]>([]);

  useEffect(() => {
    const urls = previews.current;
    return () => urls.forEach((url) => URL.revokeObjectURL(url));
  }, []);

  function add(files: FileList | null) {
    const picked = Array.from(files ?? []).map((file): PickedPhoto => {
      const preview = URL.createObjectURL(file);
      previews.current.push(preview);
      return { id: preview, preview, file, kind: 'OTHER', altText: null };
    });
    if (picked.length > 0) onChange((current) => [...current, ...picked]);
  }

  return (
    <div className="photo-grid">
      {photos.map((photo, i) => (
        <div key={photo.id} className="photo-tile">
          {photo.broken ? (
            <span className="field-error" style={{ padding: 10 }}>
              Không mở được ảnh này. Đổi sang JPG rồi chọn lại.
            </span>
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={photo.preview}
              alt={`Ảnh ${i + 1}`}
              onError={() =>
                photo.file &&
                onChange((current) => current.map((p) => (p.id === photo.id ? { ...p, broken: true } : p)))
              }
            />
          )}
          {i === 0 ? (
            <span className="photo-cover">Ảnh bìa</span>
          ) : (
            <button
              type="button"
              className="photo-cover"
              disabled={disabled}
              onClick={() => onChange((current) => [photo, ...current.filter((p) => p.id !== photo.id)])}
            >
              Đặt làm bìa
            </button>
          )}
          <button
            type="button"
            className="photo-remove"
            disabled={disabled}
            onClick={() => onChange((current) => current.filter((p) => p.id !== photo.id))}
            aria-label={`Bỏ ảnh ${i + 1}`}
          >
            ✕
          </button>
        </div>
      ))}

      <button type="button" className="photo-add" disabled={disabled} onClick={() => inputRef.current?.click()}>
        <span aria-hidden="true">+</span>
        {photos.length === 0 ? 'Chọn ảnh' : 'Thêm ảnh'}
      </button>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(e) => {
          add(e.target.files);
          e.target.value = '';
        }}
      />
    </div>
  );
}

/** Hỏi máy chủ một lần: đã cấu hình R2 chưa. */
export function useMediaStatus() {
  const [status, setStatus] = useState<{ configured: boolean; publicBaseUrl: string } | null>(null);

  useEffect(() => {
    const token = readToken();
    if (!token) return;
    adminApi
      .mediaStatus(token)
      .then(setStatus)
      .catch(() => {});
  }, []);

  return status;
}
