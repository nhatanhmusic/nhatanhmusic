/** Mốc giá và cân nặng dùng chung cho menu, bộ lọc và chữ trên thẻ "Đang lọc". */

export interface Band {
  label: string;
  min?: number;
  max?: number;
}

/** Hai đầu đều tính cả số đó, nên mốc trên trừ một đồng để không cây nào nằm hai nhóm. */
export const PRICE_BANDS: Band[] = [
  { label: 'Dưới 3 triệu', max: 2_999_999 },
  { label: '3 – 5 triệu', min: 3_000_000, max: 4_999_999 },
  { label: '5 – 10 triệu', min: 5_000_000, max: 9_999_999 },
  { label: '10 – 20 triệu', min: 10_000_000, max: 19_999_999 },
  { label: 'Từ 20 triệu', min: 20_000_000 },
];

export const WEIGHT_BANDS: Band[] = [
  { label: 'Tối đa 2,5 kg', max: 2500 },
  { label: 'Tối đa 3,5 kg', max: 3500 },
  { label: 'Tối đa 4 kg', max: 4000 },
];
