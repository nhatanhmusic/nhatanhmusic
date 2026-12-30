'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { PhotoPicker, fromSaved, uploadPhoto, useMediaStatus, type PickedPhoto } from '@/components/admin/PhotoPicker';
import { RichTextarea } from '@/components/admin/RichTextarea';
import { ApiRequestError, adminApi } from '@/lib/api';
import { discountPercent, formatVnd } from '@/lib/format';
import { readToken } from '@/lib/session';
import {
  NEXT_STATUSES,
  STATUS_LABEL,
  type BrandRow,
  type CategoryRow,
  type ItemDetail,
  type ItemStatus,
} from '@/lib/types';

/** Chọn trạng thái nào thì khách thấy gì. */
const STATUS_HINT: Record<ItemStatus, string> = {
  DRAFT: 'Khách không thấy cây này.',
  AVAILABLE: 'Khách thấy trên web và bấm mua được.',
  RESERVED: 'Ẩn khỏi danh sách. Ai có link vẫn xem được, trang ghi là đang giữ chỗ.',
  SOLD: 'Ẩn khỏi danh sách. Ai có link vẫn xem được, trang ghi là đã bán.',
  RETURNED: 'Ẩn khỏi danh sách. Chọn "Đang bán" để đăng lại.',
};

const NO_BRAND = 'none';
const NEW_BRAND = 'new';

/** Ô trên form ứng với tên trường nào trong lỗi máy chủ trả về. */
const ERROR_FIELD: Record<string, string> = {
  brand: 'brandId',
  newBrand: 'brandId',
  price: 'priceVnd',
  compareAtPrice: 'compareAtPriceVnd',
};

const numberOrNull = (value: string) => {
  const digits = value.replace(/\D/g, '');
  return digits ? Number(digits) : null;
};

/**
 * Đăng một sản phẩm: ảnh, tên, hãng, loại, giá, mô tả rồi bấm một nút.
 * Mã sản phẩm và đường dẫn để web tự đặt; phần còn lại nằm trong "Thêm chi tiết".
 */
export function ItemForm({ existing, onSaved }: { existing?: ItemDetail; onSaved?: (item: ItemDetail) => void }) {
  const router = useRouter();
  const media = useMediaStatus();
  const [brands, setBrands] = useState<BrandRow[]>([]);
  const [categories, setCategories] = useState<CategoryRow[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [progress, setProgress] = useState<string | null>(null);
  /** Cây đã tạo nhưng tải ảnh dở: bấm lại thì làm tiếp cây đó, không tạo cây thứ hai. */
  const [createdId, setCreatedId] = useState<number | null>(null);

  const card = existing?.card;
  const [form, setForm] = useState({
    title: card?.title ?? '',
    categoryId: '',
    brand: '',
    newBrand: '',
    price: card ? String(card.priceVnd) : '',
    summary: existing?.summary ?? '',
    status: (card?.status ?? 'AVAILABLE') as ItemStatus,
    weightGrams: card?.weightGrams ? String(card.weightGrams) : '',
    yearMade: card?.yearMade ? String(card.yearMade) : '',
    madeIn: card?.madeIn ?? '',
    serialNo: existing?.serialNo ?? '',
    sku: card?.sku ?? '',
    compareAtPrice: card?.compareAtPriceVnd ? String(card.compareAtPriceVnd) : '',
    acceptsOffers: card?.acceptsOffers ?? false,
    quantity: String(card?.quantity ?? 1),
  });
  const [photos, setPhotos] = useState<PickedPhoto[]>(() => fromSaved(existing?.photos ?? []));

  const busy = progress !== null;
  const quantity = numberOrNull(form.quantity) ?? 0;
  const oldPrice = numberOrNull(form.compareAtPrice);
  const off = discountPercent(numberOrNull(form.price) ?? 0, oldPrice);
  /** Cây đã có thông số thì mở sẵn, khỏi tưởng là bị mất. */
  const hasDetails = Boolean(
    card?.weightGrams || card?.yearMade || card?.madeIn || card?.acceptsOffers || existing?.serialNo,
  );
  const isDraft = !existing || existing.card.status === 'DRAFT';
  const currentCategory = card?.categorySlug;
  const currentBrand = card ? (card.brandName ?? null) : undefined;

  useEffect(() => {
    const token = readToken();
    if (!token) return;
    Promise.all([adminApi.brands(token), adminApi.categories(token)])
      .then(([brandRows, categoryRows]) => {
        setBrands(brandRows);
        setCategories(categoryRows);
        setForm((f) => ({
          ...f,
          categoryId: f.categoryId || String(categoryRows.find((c) => c.slug === currentCategory)?.id ?? ''),
          brand:
            f.brand ||
            (currentBrand === null ? NO_BRAND : String(brandRows.find((b) => b.name === currentBrand)?.id ?? '')),
        }));
      })
      .catch((err) => setError(err instanceof Error ? err.message : 'Không tải được danh sách hãng.'));
  }, [currentCategory, currentBrand]);

  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    clearError(ERROR_FIELD[key] ?? key);
  };

  /** Sửa ô nào thì tắt báo lỗi của ô đó, và cả dòng báo lỗi chung. */
  const clearError = (field: string) => {
    if (!fieldErrors[field]) return;
    setFieldErrors(({ [field]: _, ...rest }) => rest);
    setError(null);
  };

  const fieldError = (field: string) =>
    fieldErrors[field] && <span className="field-error">{fieldErrors[field]}</span>;

  const body = (status: ItemStatus, list: PickedPhoto[]) => ({
    title: form.title.trim(),
    categoryId: form.categoryId ? Number(form.categoryId) : null,
    brandId: /^\d+$/.test(form.brand) ? Number(form.brand) : null,
    brandName: form.brand === NEW_BRAND ? form.newBrand.trim() : null,
    priceVnd: numberOrNull(form.price),
    summary: form.summary.trim() || null,
    status,
    slug: card?.slug ?? null,
    sku: form.sku.trim() || null,
    serialNo: form.serialNo.trim() || null,
    weightGrams: numberOrNull(form.weightGrams),
    yearMade: numberOrNull(form.yearMade),
    madeIn: form.madeIn.trim() || null,
    compareAtPriceVnd: numberOrNull(form.compareAtPrice),
    acceptsOffers: form.acceptsOffers,
    quantity,
    photos: list
      .filter((p) => p.key)
      .map((p, i) => ({
        key: p.key,
        kind: i === 0 ? 'MAIN' : p.kind === 'MAIN' ? 'OTHER' : p.kind,
        altText: p.altText,
      })),
  });

  /** Kiểm trước khi gửi: báo một lượt mọi ô còn thiếu. */
  function missing(status: ItemStatus): Record<string, string> {
    return {
      ...(photos.some((p) => p.broken)
        ? { photos: 'Có ảnh không mở được. Bỏ ảnh đó ra rồi lưu lại.' }
        : isDraft && status === 'AVAILABLE' && photos.length === 0
          ? { photos: 'Chọn ít nhất một ảnh.' }
          : {}),
      ...(form.title.trim() ? {} : { title: 'Nhập tên sản phẩm.' }),
      ...(form.brand === '' ? { brandId: 'Chọn hãng.' } : {}),
      ...(form.brand === NEW_BRAND && !form.newBrand.trim() ? { brandId: 'Nhập tên hãng.' } : {}),
      ...(form.categoryId ? {} : { categoryId: 'Chọn loại sản phẩm.' }),
      ...(numberOrNull(form.price) === null ? { priceVnd: 'Nhập giá bán.' } : {}),
      ...(oldPrice !== null && oldPrice <= (numberOrNull(form.price) ?? 0)
        ? { compareAtPriceVnd: 'Giá cũ phải cao hơn giá bán. Không giảm giá thì để trống.' }
        : {}),
      ...(quantity >= 1 && quantity <= 9999 ? {} : { quantity: 'Nhập số lượng, ít nhất là 1.' }),
    };
  }

  async function save(status: ItemStatus) {
    const token = readToken();
    if (!token) {
      router.replace('/dang-nhap');
      return;
    }
    const problems = missing(status);
    setFieldErrors(problems);
    if (Object.keys(problems).length > 0) {
      setError(Object.values(problems).join(' '));
      return;
    }

    setError(null);
    setProgress('Đang lưu…');
    let id = card?.id ?? createdId;
    let list = photos;
    try {
      const pending = photos.filter((p) => !p.key && p.file);
      // Ảnh cần mã số của cây để đặt tên file, nên tạo bản nháp trước rồi mới tải ảnh.
      if (id === null && pending.length > 0) {
        id = (await adminApi.create(token, body('DRAFT', []))).card.id;
        setCreatedId(id);
      }
      for (const [i, photo] of pending.entries()) {
        setProgress(`Đang tải ảnh ${i + 1}/${pending.length}…`);
        const key = await uploadPhoto(token, id!, photo.file!);
        list = list.map((p) => (p.id === photo.id ? { ...p, key } : p));
        setPhotos(list); // Tải tới đâu nhớ tới đó, lỗi giữa chừng thì chỉ tải nốt phần còn lại.
      }

      setProgress('Đang lưu…');
      const saved =
        id === null
          ? await adminApi.create(token, body(status, list))
          : await adminApi.update(token, id, body(status, list));
      if (onSaved) {
        onSaved(saved);
        setProgress(null);
      } else {
        window.scrollTo({ top: 0 });
        router.push(`/admin/dan/${saved.card.id}?saved=1`);
      }
    } catch (err) {
      const reason =
        err instanceof ApiRequestError
          ? [err.message, ...Object.values(err.fields ?? {})].join(' ')
          : err instanceof Error
            ? err.message
            : 'Kiểm tra lại mạng.';
      if (err instanceof ApiRequestError && err.fields) setFieldErrors(err.fields);
      setError(
        !existing && id !== null
          ? `${reason} Thông tin đã lưu thành bản nháp, chưa hiện trên web. Bấm lại nút bên dưới để làm tiếp.`
          : reason,
      );
      setProgress(null);
    }
  }

  async function remove() {
    const token = readToken();
    if (!token || !existing) return;
    if (!confirm(`Xóa "${existing.card.title}" khỏi web?`)) return;
    try {
      await adminApi.remove(token, existing.card.id);
      router.push('/admin/dan');
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Không xóa được.');
    }
  }

  return (
    <form
      className="item-form"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (!busy) save(isDraft ? 'AVAILABLE' : form.status);
      }}
    >
      <section className="card item-form-card">
        <div className="field">
          <span className="field-label">Ảnh sản phẩm</span>
          <PhotoPicker
            photos={photos}
            onChange={(update) => {
              setPhotos(update);
              clearError('photos');
            }}
            disabled={busy || media?.configured === false}
          />
          {fieldError('photos')}
          <span className="field-hint">
            {media?.configured === false
              ? 'Kho ảnh Cloudflare R2 chưa được cấu hình nên chưa tải ảnh lên được.'
              : 'Chọn nhiều ảnh cùng lúc được. Ảnh đầu tiên là ảnh bìa.'}
          </span>
        </div>

        <label className="field">
          <span className="field-label">Tên sản phẩm</span>
          <input
            className="input"
            value={form.title}
            maxLength={240}
            onChange={(e) => set('title', e.target.value)}
            placeholder="Yamaha Pacifica 112V màu đỏ"
          />
          {fieldError('title')}
        </label>

          <div className="field">
            <label className="field-label" htmlFor="item-brand">
              Hãng
            </label>
            <select id="item-brand" className="input" value={form.brand} onChange={(e) => set('brand', e.target.value)}>
              <option value="">Chọn hãng</option>
              {brands.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
              <option value={NEW_BRAND}>+ Hãng khác (gõ tên)</option>
              <option value={NO_BRAND}>Không rõ hãng</option>
            </select>
            {form.brand === NEW_BRAND && (
              <input
                className="input"
                value={form.newBrand}
                maxLength={120}
                onChange={(e) => set('newBrand', e.target.value)}
                placeholder="Tên hãng, ví dụ Martin"
                aria-label="Tên hãng mới"
                autoFocus
              />
            )}
            {fieldError('brandId')}
          </div>

        <div className="field" role="group" aria-label="Loại sản phẩm">
          <span className="field-label">Loại</span>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {categories.map((c) => (
              <button
                key={c.id}
                type="button"
                className={`pill item-form-pill${form.categoryId === String(c.id) ? ' pill-on' : ''}`}
                onClick={() => set('categoryId', String(c.id))}
                aria-pressed={form.categoryId === String(c.id)}
              >
                {c.name}
              </button>
            ))}
          </div>
          {fieldError('categoryId')}
        </div>

        <div className="grid-2" style={{ gap: 16 }}>
          <label className="field">
            <span className="field-label">Giá bán (đồng)</span>
            <input
              className="input"
              inputMode="numeric"
              value={form.price}
              onChange={(e) => set('price', e.target.value)}
              placeholder="8500000"
            />
            {fieldError('priceVnd') || (
              <span className="field-hint">
                {numberOrNull(form.price) === null ? 'Gõ đủ số 0.' : `Khách sẽ thấy: ${formatVnd(numberOrNull(form.price))}`}
              </span>
            )}
          </label>

          <label className="field">
            <span className="field-label">Giá cũ, gạch ngang (không bắt buộc)</span>
            <input
              className="input"
              inputMode="numeric"
              value={form.compareAtPrice}
              onChange={(e) => set('compareAtPrice', e.target.value)}
              placeholder="9500000"
            />
            {fieldError('compareAtPriceVnd') || (
              <span className="field-hint">
                {off
                  ? `Khách sẽ thấy: ${formatVnd(oldPrice)}, nhãn -${off}%`
                  : 'Có giảm giá thì điền giá trước khi giảm.'}
              </span>
            )}
          </label>
        </div>

        <label className="field">
          <span className="field-label">Số lượng</span>
          <input
            className="input"
            style={{ maxWidth: 160 }}
            inputMode="numeric"
            value={form.quantity}
            onChange={(e) => set('quantity', e.target.value)}
          />
          {fieldError('quantity') || (
            <span className="field-hint">
              {quantity > 1
                ? `Khách sẽ thấy: Còn ${quantity} cây`
                : 'Cùng một mẫu có nhiều cây thì ghi số cây, khỏi đăng nhiều lần.'}
            </span>
          )}
        </label>

        <div className="field">
          <span className="field-label">Mô tả</span>
          <RichTextarea
            value={form.summary}
            onChange={(next) => set('summary', next)}
            placeholder="Đàn thế nào, âm thanh ra sao, có gì đi kèm…"
          />
        </div>

        {!isDraft && (
          <label className="field">
            <span className="field-label">Trạng thái</span>
            <select
              className="input"
              value={form.status}
              onChange={(e) => set('status', e.target.value as ItemStatus)}
            >
              {[existing.card.status, ...NEXT_STATUSES[existing.card.status]].map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABEL[s]}
                </option>
              ))}
            </select>
            <span className="field-hint">{STATUS_HINT[form.status]}</span>
          </label>
        )}
      </section>

      <details className="card item-form-more" open={hasDetails}>
        <summary>Thêm chi tiết (không bắt buộc)</summary>
        <div className="item-form-card">
          <span className="field-hint">Ô nào để trống thì trang khách không hiện dòng đó.</span>

          <div className="grid-3" style={{ gap: 16 }}>
            <label className="field">
              <span className="field-label">Cân nặng (gram)</span>
              <input
                className="input"
                inputMode="numeric"
                value={form.weightGrams}
                onChange={(e) => set('weightGrams', e.target.value)}
                placeholder="3520"
              />
              {fieldError('weightGrams')}
            </label>
            <label className="field">
              <span className="field-label">Năm sản xuất</span>
              <input
                className="input"
                inputMode="numeric"
                value={form.yearMade}
                onChange={(e) => set('yearMade', e.target.value)}
                placeholder="2019"
              />
              {fieldError('yearMade')}
            </label>
            <label className="field">
              <span className="field-label">Nơi sản xuất</span>
              <input
                className="input"
                value={form.madeIn}
                maxLength={80}
                onChange={(e) => set('madeIn', e.target.value)}
                placeholder="Indonesia"
              />
            </label>
            <label className="field">
              <span className="field-label">Số serial</span>
              <input
                className="input"
                value={form.serialNo}
                maxLength={120}
                onChange={(e) => set('serialNo', e.target.value)}
              />
              {quantity > 1 && (
                <span className="field-hint">Từ 2 cây trở lên, web không hiện serial vì mỗi cây một số.</span>
              )}
            </label>
            <label className="field">
              <span className="field-label">Mã sản phẩm</span>
              <input
                className="input"
                value={form.sku}
                maxLength={60}
                onChange={(e) => set('sku', e.target.value)}
                placeholder="Để trống, web tự đặt"
              />
            </label>
          </div>

          <label className="frow" style={{ gap: 10 }}>
            <input
              type="checkbox"
              checked={form.acceptsOffers}
              onChange={(e) => set('acceptsOffers', e.target.checked)}
            />
            <span className="box">{form.acceptsOffers && '✓'}</span>
            Cho khách trả giá qua Zalo
          </label>
        </div>
      </details>

      {error && (
        <div className="notice" role="alert">
          {error}
        </div>
      )}

      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
        <button className="btn" type="submit" disabled={busy}>
          {progress ?? (isDraft ? 'Đăng lên web' : 'Lưu thay đổi')}
        </button>
        {isDraft && (
          <button type="button" className="btn btn-alt" disabled={busy} onClick={() => save('DRAFT')}>
            Lưu nháp
          </button>
        )}
        {existing && (
          <button
            type="button"
            className="btn btn-alt"
            style={{ marginLeft: 'auto', borderColor: 'var(--color-danger)', color: 'var(--color-danger)' }}
            disabled={busy}
            onClick={remove}
          >
            Xóa
          </button>
        )}
      </div>
    </form>
  );
}
