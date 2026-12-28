'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useCallback, useMemo, useState } from 'react';
import { IconCheck, IconCross } from '@/components/ui/Icons';
import { formatVnd } from '@/lib/format';
import type { ItemFilters } from '@/lib/types';

/**
 * Bộ lọc nằm trên URL để chia sẻ link được (design/FRONTEND.md).
 * Bấm là điều hướng luôn — không cần nút "Áp dụng" cho bộ lọc đơn giản,
 * riêng khoảng giá thì có nút vì gõ số xong mới biết là xong.
 */
export function FilterSidebar({ facets }: { facets: ItemFilters }) {
  const router = useRouter();
  const params = useSearchParams();
  const [open, setOpen] = useState(false);

  const current = useMemo(
    () => ({
      category: params.get('category') ?? '',
      brands: params.getAll('brand'),
      grades: params.getAll('grade'),
      priceMin: params.get('priceMin') ?? '',
      priceMax: params.get('priceMax') ?? '',
      weightMax: params.get('weightMax') ?? '',
    }),
    [params],
  );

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

  const applyPrice = (formData: FormData) => {
    const next = new URLSearchParams(params.toString());
    for (const key of ['priceMin', 'priceMax']) {
      const raw = String(formData.get(key) ?? '').replace(/\D/g, '');
      if (raw) next.set(key, raw);
      else next.delete(key);
    }
    push(next);
  };

  const checkList = (key: 'grade' | 'brand', options: ItemFilters['brands'], chosen: string[]) =>
    options.map((option) => {
      const checked = chosen.includes(option.value);
      return (
        <label className="frow" key={option.value}>
          <input type="checkbox" checked={checked} onChange={() => toggleMulti(key, option.value)} />
          <span className="box">{checked && <IconCheck size={13} />}</span>
          {option.label}
          <span className="count">{option.count}</span>
        </label>
      );
    });

  const pills = (key: 'category' | 'weightMax', chosen: string, options: { value: string; label: string; count?: number }[]) => (
    <div className="pill-row">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          className={`pill${chosen === option.value ? ' pill-on' : ''}`}
          onClick={() => setSingle(key, option.value)}
          aria-pressed={chosen === option.value}
        >
          {option.label}
          {option.count !== undefined && <small>{option.count}</small>}
        </button>
      ))}
    </div>
  );

  return (
    <aside className="filters" aria-label="Bộ lọc sản phẩm">
      {/* Trên điện thoại bộ lọc gập lại, để khách thấy đàn ngay */}
      <button
        type="button"
        className="btn btn-alt filters-toggle"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-controls="bo-loc"
      >
        {open ? 'Đóng bộ lọc' : 'Lọc theo loại, hãng, giá'}
      </button>

      <div id="bo-loc" className={open ? 'filters-body is-open' : 'filters-body'}>
        <div className="fgroup">
          <h2>Loại sản phẩm</h2>
          {pills('category', current.category, facets.categories)}
        </div>

        <div className="fgroup">
          <h2>Hãng</h2>
          {checkList('brand', facets.brands, current.brands)}
        </div>

        <form action={applyPrice} className="fgroup">
          <h2>Khoảng giá</h2>
          <div className="price-range">
            <input
              key={`min${current.priceMin}`}
              className="input"
              name="priceMin"
              inputMode="numeric"
              defaultValue={current.priceMin}
              placeholder="Từ"
              aria-label="Giá thấp nhất, đồng"
            />
            <input
              key={`max${current.priceMax}`}
              className="input"
              name="priceMax"
              inputMode="numeric"
              defaultValue={current.priceMax}
              placeholder="Đến"
              aria-label="Giá cao nhất, đồng"
            />
          </div>
          {facets.maxPriceVnd > 0 && (
            <span className="field-hint">
              Đang có từ {formatVnd(facets.minPriceVnd)} đến {formatVnd(facets.maxPriceVnd)}
            </span>
          )}
          <button type="submit" className="btn btn-alt btn-sm">
            Lọc theo giá
          </button>
        </form>

        {facets.grades.length > 0 && (
          <div className="fgroup">
            <h2>Tình trạng</h2>
            {checkList('grade', facets.grades, current.grades)}
            <Link href="/thang-tinh-trang" className="link">
              Các mức này nghĩa là gì?
            </Link>
          </div>
        )}

        <div className="fgroup">
          <h2>Cân nặng</h2>
          {pills('weightMax', current.weightMax, [
            { value: '2500', label: 'Dưới 2,5 kg' },
            { value: '3500', label: 'Dưới 3,5 kg' },
            { value: '4000', label: 'Dưới 4 kg' },
          ])}
        </div>
      </div>
    </aside>
  );
}

/** Chip cho từng bộ lọc đang bật, bấm chữ X là bỏ. */
export function ActiveFilterChips({ facets }: { facets: ItemFilters }) {
  const router = useRouter();
  const params = useSearchParams();

  const labelOf = (key: string, value: string) => {
    const source =
      key === 'brand' ? facets.brands : key === 'grade' ? facets.grades : facets.categories;
    return source.find((o) => o.value === value)?.label ?? value;
  };

  const chips: { key: string; value: string; label: string }[] = [];
  for (const key of ['category', 'brand', 'grade'] as const) {
    for (const value of params.getAll(key)) {
      chips.push({ key, value, label: labelOf(key, value) });
    }
  }
  const priceMin = params.get('priceMin');
  const priceMax = params.get('priceMax');
  if (priceMin || priceMax) {
    chips.push({
      key: 'price',
      value: '',
      label: `${priceMin ? formatVnd(Number(priceMin)) : 'từ đầu'} – ${priceMax ? formatVnd(Number(priceMax)) : 'trở lên'}`,
    });
  }
  const weightMax = params.get('weightMax');
  if (weightMax) {
    chips.push({ key: 'weightMax', value: weightMax, label: `Dưới ${String(Number(weightMax) / 1000).replace('.', ',')} kg` });
  }
  const q = params.get('q');
  if (q) chips.push({ key: 'q', value: q, label: `Tìm: ${q}` });

  if (chips.length === 0) return null;

  const remove = (key: string, value: string) => {
    const next = new URLSearchParams(params.toString());
    if (key === 'price') {
      next.delete('priceMin');
      next.delete('priceMax');
    } else if (key === 'brand' || key === 'grade') {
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
      <Link href="/dan" className="link">
        Xóa hết bộ lọc
      </Link>
    </>
  );
}

const SORTS = [
  ['newest', 'Mới về trước'],
  ['price_asc', 'Giá thấp đến cao'],
  ['price_desc', 'Giá cao đến thấp'],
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
    <label className="sort">
      Sắp xếp
      <select className="input" value={value} onChange={(e) => change(e.target.value)}>
        {SORTS.map(([v, label]) => (
          <option key={v} value={v}>
            {label}
          </option>
        ))}
      </select>
    </label>
  );
}
