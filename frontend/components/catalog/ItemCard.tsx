import Link from 'next/link';
import { ConditionBadge } from '@/components/ui/ConditionBadge';
import { formatVnd, formatWeight } from '@/lib/format';
import type { ItemCard as ItemCardType } from '@/lib/types';

/** Chỉ gắn nhãn khi có thông tin thật để nói, nhãn dán khắp nơi thì thành vô nghĩa. */
function statusTag(item: ItemCardType): string | null {
  if (item.status === 'SOLD') return 'Đã bán';
  if (item.status === 'RESERVED') return 'Đang giữ chỗ';
  if (item.source === 'CONSIGNMENT') return 'Ký gửi';
  return null;
}

export function ItemCard({ item, badge }: { item: ItemCardType; /** Dòng chữ nhỏ trên ảnh. */ badge?: string }) {
  const tag = statusTag(item);
  const facts = [item.yearMade, formatWeight(item.weightGrams), item.madeIn].filter(Boolean).join(' · ');

  return (
    <Link href={`/dan/${item.slug}`} className="item-card">
      <div className="item-photo">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={item.mainPhotoUrl ?? '/media/placeholder/item.webp'}
          alt={`${item.title}, ảnh chụp tại shop`}
          loading="lazy"
        />
        {tag && <span className="tag tag-dark">{tag}</span>}
        {badge && <span className="item-badge">{badge}</span>}
      </div>
      <h3>{item.title}</h3>
      {(item.conditionGrade || facts) && (
        <div className="item-meta">
          <ConditionBadge grade={item.conditionGrade} />
          {facts && <span>{facts}</span>}
        </div>
      )}
      <p className="item-price">
        <b>{formatVnd(item.priceVnd)}</b>
        {item.compareAtPriceVnd && item.compareAtPriceVnd > item.priceVnd && (
          <s>{formatVnd(item.compareAtPriceVnd)}</s>
        )}
        {item.acceptsOffers && item.status !== 'SOLD' && <span>Nhận trả giá</span>}
      </p>
    </Link>
  );
}
