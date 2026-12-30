'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useMemo, useState } from 'react';
import { IconCheck, IconCross } from '@/components/ui/Icons';
import { PRICE_BANDS } from '@/lib/bands';
import { formatVnd } from '@/lib/format';
import type { BandOption, ItemFilters } from '@/lib/types';

/** Bộ lọc nằm trên URL để chia sẻ link được. Bấm mục nào là lọc luôn, không có nút "Áp dụng". */
export function FilterSidebar({ facets, total }: { facets: ItemFilters; total: number }) {
  const router = useRouter();
  const params = useSearchParams();
  /** Chỉ dùng trên màn hình hẹp: bộ lọc gập lại để khách thấy đàn trước. */
  const [open, setOpen] = useState(false);

  const current = useMemo(
    () => ({
      category: params.get('category') ?? '',
      brands: params.getAll('brand'),
      priceMin: params.get('priceMin') ?? '',
      priceMax: params.get('priceMax') ?? '',
      weightMax: params.get('weightMax') ?? '',
    }),
    [params],
  );
  /** Số mục đang bật. Từ khóa tìm kiếm không nằm trong bộ lọc nên không tính. */
  const active =
    (current.category ? 1 : 0) +
    current.brands.length +
    (current.priceMin || current.priceMax ? 1 : 0) +
    (current.weightMax ? 1 : 0);
  const isPrice = (band: BandOption) =>
    current.priceMin === String(band.min ?? '') && current.priceMax === String(band.max ?? '');

  const push = useCallback(
    (next: URLSearchParams) => {
      next.delete('page'); // đổi bộ lọc thì về trang 1
      router.push(`/dan${next.toString() ? `?${next}` : ''}`, { scroll: false });
    },
    [router],
  );

  const toggleMulti = (key: string, value: string) => {
    const next = new URLSearchParams(params.toString());
    const existing = next.getAll(key);
    next.delete(key);
    const after = existing.includes(value)
      ? existing.filter((v) => v !== value)
      : [...existing, value];
    after.forEach((v) => next.append(key, v));
    push(next);
  };

  const setSingle = (key: string, value: string) => {
    const next = new URLSearchParams(params.toString());
    if (!value || next.get(key) === value) next.delete(key);
    else next.set(key, value);
    push(next);
  };

  /** Bấm lại mốc đang chọn là bỏ mốc đó. */
  const setPrice = (band: BandOption) => {
    const next = new URLSearchParams(params.toString());
    next.delete('priceMin');
    next.delete('priceMax');
    if (!isPrice(band)) {
      if (band.min !== undefined) next.set('priceMin', String(band.min));
      if (band.max !== undefined) next.set('priceMax', String(band.max));
    }
    push(next);
  };

  const pill = (label: string, count: number, on: boolean, onClick: () => void) => (
    <button
      key={label}
      type="button"
      className={`pill${on ? ' pill-on' : ''}`}
      onClick={onClick}
      aria-pressed={on}
      disabled={count === 0 && !on}
    >
      {label}
      <span style={{ color: 'var(--color-muted-2)', marginLeft: 5 }}>{count}</span>
    </button>
  );

  return (
    <aside className="card filters" aria-label="Bộ lọc sản phẩm">
      <button type="button" className="filters-toggle" aria-expanded={open} onClick={() => setOpen(!open)}>
        {open ? 'Đóng bộ lọc' : 'Lọc theo loại, hãng, giá'}
        {!open && active > 0 && <span className="badge-count">{active}</span>}
      </button>
      <div className={`filters-body${open ? ' is-open' : ''}`}>
        <div className="fgroup">
          <div className="fhead">Loại sản phẩm</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {facets.categories.map((cat) =>
              pill(cat.label, cat.count, current.category === cat.value, () => setSingle('category', cat.value)),
            )}
          </div>
      </div>

      <div className="fgroup">
        <div className="fhead">Hãng</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
          {facets.brands.map((brand) => {
            const checked = current.brands.includes(brand.value);
            return (
              <label className={`frow${brand.count === 0 && !checked ? ' frow-off' : ''}`} key={brand.value}>
                <input
                  type="checkbox"
                  checked={checked}
                  disabled={brand.count === 0 && !checked}
                  onChange={() => toggleMulti('brand', brand.value)}
                />
                <span className="box">{checked && <IconCheck size={10} color="var(--color-cream)" />}</span>
                {brand.label}
                <span className="count">{brand.count}</span>
              </label>
            );
          })}
        </div>
      </div>

      <div className="fgroup">
        <div className="fhead">Giá</div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {facets.prices.map((band) => pill(band.label, band.count, isPrice(band), () => setPrice(band)))}
        </div>
      </div>

      {facets.weights.length > 0 && (
        <div className="fgroup">
          <div className="fhead">Cân nặng</div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            {facets.weights.map((band) =>
              pill(band.label, band.count, current.weightMax === String(band.max), () =>
                setSingle('weightMax', String(band.max)),
              ),
            )}
          </div>
          <p className="field-hint" style={{ paddingTop: 10 }}>
            Chỉ gồm những cây shop đã ghi cân nặng.
          </p>
        </div>
      )}

      {active > 0 && (
        <div style={{ paddingTop: 18 }}>
          <button
            type="button"
            className="btn btn-alt btn-sm"
            style={{ width: '100%' }}
            onClick={() => router.push('/dan')}
          >
            <IconCross /> Xóa hết bộ lọc
          </button>
        </div>
      )}
        <button type="button" className="btn filters-done" onClick={() => setOpen(false)}>
          {total > 0 ? `Xem ${total} mẫu` : 'Đóng bộ lọc'}
        </button>
      </div>
    </aside>
  );
}

/** Chip cho từng bộ lọc đang bật, bấm chữ X là bỏ. */
export function ActiveFilterChips({ facets, categoryName }: { facets: ItemFilters; categoryName?: string }) {
  const router = useRouter();
  const params = useSearchParams();

  const labelOf = (key: string, value: string) => {
    if (key === 'category') return categoryName ?? value;
    return facets.brands.find((o) => o.value === value)?.label ?? value;
  };

  const chips: { key: string; value: string; label: string }[] = [];
  for (const key of ['category', 'brand'] as const) {
    for (const value of params.getAll(key)) {
      chips.push({ key, value, label: labelOf(key, value) });
    }
  }
  const priceMin = params.get('priceMin');
  const priceMax = params.get('priceMax');
  if (priceMin || priceMax) {
    const band = PRICE_BANDS.find(
      (b) => String(b.min ?? '') === (priceMin ?? '') && String(b.max ?? '') === (priceMax ?? ''),
    );
    chips.push({
      key: 'price',
      value: '',
      label:
        band?.label ??
        `${priceMin ? formatVnd(Number(priceMin)) : 'từ đầu'} – ${priceMax ? formatVnd(Number(priceMax)) : 'trở lên'}`,
    });
  }
  const weightMax = params.get('weightMax');
  if (weightMax) {
    chips.push({ key: 'weightMax', value: weightMax, label: `Tối đa ${String(Number(weightMax) / 1000).replace('.', ',')} kg` });
  }
  const q = params.get('q');
  if (q) chips.push({ key: 'q', value: q, label: `Tìm: ${q}` });

  if (chips.length === 0) return null;

  const remove = (key: string, value: string) => {
    const next = new URLSearchParams(params.toString());
    if (key === 'price') {
      next.delete('priceMin');
      next.delete('priceMax');
    } else if (key === 'brand') {
      const rest = next.getAll(key).filter((v) => v !== value);
      next.delete(key);
      rest.forEach((v) => next.append(key, v));
    } else {
      next.delete(key);
    }
    next.delete('page');
    router.push(`/dan${next.toString() ? `?${next}` : ''}`, { scroll: false });
  };

  return (
    <>
      <span style={{ fontSize: 13.5, color: 'var(--color-muted)' }}>Đang lọc:</span>
      {chips.map((chip) => (
        <button
          key={`${chip.key}-${chip.value}`}
          type="button"
          className="chip"
          onClick={() => remove(chip.key, chip.value)}
          aria-label={`Bỏ lọc ${chip.label}`}
        >
          {chip.label}
          <IconCross />
        </button>
      ))}
    </>
  );
}

const SORTS = [
  ['newest', 'Mới về trước'],
  ['price_asc', 'Giá thấp → cao'],
  ['price_desc', 'Giá cao → thấp'],
  ['weight_asc', 'Nhẹ nhất'],
] as const;

export function SortControl() {
  const router = useRouter();
  const params = useSearchParams();
  const value = params.get('sort') ?? 'newest';

  const change = (next: string) => {
    const sp = new URLSearchParams(params.toString());
    if (next === 'newest') sp.delete('sort');
    else sp.set('sort', next);
    sp.delete('page');
    router.push(`/dan${sp.toString() ? `?${sp}` : ''}`, { scroll: false });
  };

  return (
    <label
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 9,
        border: '1px solid var(--color-line)',
        background: 'var(--color-paper)',
        borderRadius: 'var(--radius)',
        height: 40,
        padding: '0 13px',
        fontSize: 13.5,
        fontWeight: 500,
      }}
    >
      Sắp xếp:
      <select
        value={value}
        onChange={(e) => change(e.target.value)}
        style={{
          border: 0,
          background: 'transparent',
          fontFamily: 'var(--font-body)',
          fontSize: 13.5,
          fontWeight: 600,
          color: 'var(--color-ink)',
          outline: 'none',
        }}
      >
        {SORTS.map(([v, label]) => (
          <option key={v} value={v}>
            {label}
          </option>
        ))}
      </select>
    </label>
  );
}
