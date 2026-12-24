import type { ShopContact } from './settings';

/** Link mở khung chat Zalo của shop. Null khi chủ shop chưa điền số. */
export function zaloUrl(shop: ShopContact): string | null {
  const digits = (shop.zalo?.trim() || shop.phone).replace(/\D/g, '');
  return digits.length >= 9 ? `https://zalo.me/${digits}` : null;
}

export function telUrl(shop: ShopContact): string | null {
  const digits = shop.phone.replace(/[^\d+]/g, '');
  return digits.length >= 9 ? `tel:${digits}` : null;
}
