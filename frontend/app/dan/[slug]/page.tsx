import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ItemCard } from '@/components/catalog/ItemCard';
import { Gallery } from '@/components/catalog/Gallery';
import {
  BuyBox,
  FlawList,
  InspectionChecklist,
  SpecTable,
} from '@/components/catalog/ItemDetailParts';
import { SectionHeading, SiteFrame } from '@/components/ui/SiteChrome';
import { formatWeight } from '@/lib/format';
import { RichBlock } from '@/lib/richtext';
import { getItem, getRelated, getSettings } from '@/lib/server/public';
import { SHOP } from '@/lib/shop';
import { GRADE_LABEL } from '@/lib/types';

export const revalidate = 60;

/** Danh sách rỗng: không dựng sẵn cây nào lúc build, nhưng cây đã mở một lần thì được cache. */
export function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ slug: string }> };

/**
 * Mục 10 — render ở server, og:image trỏ tới ẢNH THẬT của đúng cây này
 * để dán link vào Zalo/Facebook là hiện ảnh.
 */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const item = await getItem(slug);
  if (!item) return { title: 'Không tìm thấy cây đàn' };

  const weight = formatWeight(item.card.weightGrams);
  const facts = [item.card.conditionGrade && GRADE_LABEL[item.card.conditionGrade], weight].filter(Boolean).join(', ');
  const title = facts ? `${item.card.title} — ${facts}` : item.card.title;
  const description =
    item.summary ??
    `${item.card.title} đang bán tại ${SHOP.shortName}. ${item.inspection ? 'Đã qua kiểm tra 32 điểm.' : 'Xem ảnh, giá và nhắn Zalo cho shop.'}`;
  const image = item.photos[0]?.url;

  return {
    title,
    description,
    alternates: { canonical: `/dan/${item.card.slug}` },
    openGraph: {
      title: `${title} | ${SHOP.shortName}`,
      description,
      type: 'website',
      url: `/dan/${item.card.slug}`,
      images: image ? [{ url: image, alt: item.photos[0]?.altText ?? item.card.title }] : undefined,
    },
  };
}

export default async function ItemDetailPage({ params }: Props) {
  const { slug } = await params;
  const item = await getItem(slug);
  if (!item) notFound();

  const [related, settings] = await Promise.all([
    getRelated(item.card.id, 4),
    getSettings(),
  ]);
  const text = settings.product_page;

  // schema.org/Product — mục 10
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: item.card.title,
    description: item.summary ?? item.modelDescription ?? undefined,
    sku: item.card.sku,
    ...(item.serialNo ? { serialNumber: item.serialNo } : {}),
    ...(item.card.brandName ? { brand: { '@type': 'Brand', name: item.card.brandName } } : {}),
    image: item.photos.map((p) => p.url),
    ...(item.card.weightGrams
      ? { weight: { '@type': 'QuantitativeValue', value: item.card.weightGrams, unitCode: 'GRM' } }
      : {}),
    offers: {
      '@type': 'Offer',
      priceCurrency: 'VND',
      price: item.card.priceVnd,
      ...(item.card.conditionGrade
        ? {
            itemCondition:
              item.card.conditionGrade === 'NEW'
                ? 'https://schema.org/NewCondition'
                : 'https://schema.org/UsedCondition',
          }
        : {}),
      availability:
        item.card.status === 'AVAILABLE'
          ? 'https://schema.org/InStock'
          : item.card.status === 'SOLD'
            ? 'https://schema.org/SoldOut'
            : 'https://schema.org/LimitedAvailability',
      url: `${SHOP.siteUrl}/dan/${item.card.slug}`,
      seller: { '@type': 'Organization', name: SHOP.name },
    },
  };

  return (
    <SiteFrame>
      <script
        type="application/ld+json"
        // Đổi dấu < để chữ trong mô tả không đóng được thẻ script.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }}
      />

      <section className="container detail">
        <Gallery photos={item.photos} title={item.card.title} serialNo={item.serialNo} />
        <BuyBox item={item} promises={settings.buybox_promises} shop={settings.shop_contact} text={text} />
      </section>

      <section className="container section detail-text">
        {(item.summary || item.modelDescription) && (
          <div>
            <h2>{text.descriptionTitle}</h2>
            {item.summary && <RichBlock text={item.summary} />}
            {item.modelDescription && <RichBlock text={item.modelDescription} />}
          </div>
        )}
        <div>
          <h2>{text.specsTitle}</h2>
          <SpecTable item={item} />
        </div>
      </section>

      {/* Chưa ghi vết nào và cũng chưa có phiếu kiểm tra thì không nói là "không có khuyết điểm". */}
      {(item.flaws.length > 0 || item.inspection) && (
        <FlawList flaws={item.flaws} grade={item.card.conditionGrade} text={text} />
      )}

      {item.inspection && <InspectionChecklist inspection={item.inspection} text={text} />}

      {related.length > 0 && (
        <section className="container section">
          <SectionHeading
            title={text.relatedTitle}
            href={`/dan?category=${item.card.categorySlug}`}
            linkLabel={text.relatedLinkLabel}
          />
          <div className="item-grid">
            {related.map((other) => (
              <ItemCard key={other.id} item={other} />
            ))}
          </div>
        </section>
      )}
    </SiteFrame>
  );
}
