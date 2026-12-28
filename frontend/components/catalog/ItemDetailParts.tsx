import Link from 'next/link';
import { ConditionBadge } from '@/components/ui/ConditionBadge';
import { ZaloButton } from '@/components/ui/ZaloButton';
import { IconCheck, IconCross, IconReturn, IconShield, IconTruck } from '@/components/ui/Icons';
import { discountPercent, formatDate, formatVnd, formatWeight, monthlyInstallment } from '@/lib/format';
import { RichText } from '@/lib/richtext';
import {
  contactVars,
  fillPlaceholders,
  type BuyBoxPromise,
  type ProductPage,
  type ShopContact,
} from '@/lib/settings';
import { SHOP } from '@/lib/shop';
import { telUrl, zaloUrl } from '@/lib/zalo';
import { GRADE_LABEL, SOURCE_LABEL, type FlawView, type InspectionView, type ItemDetail } from '@/lib/types';

const PROMISE_ICON = { truck: IconTruck, shield: IconShield, return: IconReturn };

/** Chỉ những thông tin chủ shop đã nhập. "Shop thu mua" là giá trị mặc định nên không hiện. */
function ownFacts({ card }: ItemDetail): [string, string][] {
  const weight = formatWeight(card.weightGrams);
  return [
    ...(weight ? [['Cân nặng', weight]] : []),
    ...(card.yearMade ? [['Năm sản xuất', String(card.yearMade)]] : []),
    ...(card.madeIn ? [['Nơi sản xuất', card.madeIn]] : []),
    ...(card.source !== 'PURCHASED' ? [['Nguồn gốc', SOURCE_LABEL[card.source]]] : []),
  ] as [string, string][];
}

/** Hộp mua: chốt đơn qua Zalo, web không nhận đặt hàng. Đàn đã bán thì ẩn nút. */
export function BuyBox({
  item,
  promises,
  shop,
  text,
}: {
  item: ItemDetail;
  promises: BuyBoxPromise[];
  shop: ShopContact;
  text: ProductPage;
}) {
  const card = item.card;
  const off = discountPercent(card.priceVnd, card.compareAtPriceVnd);
  const sold = card.status === 'SOLD';
  const reserved = card.status === 'RESERVED';
  const zalo = zaloUrl(shop);
  const tel = telUrl(shop);
  const itemRef = `${card.title} (SKU ${card.sku}), giá ${formatVnd(card.priceVnd)}\n${SHOP.siteUrl}/dan/${card.slug}`;
  const facts = ownFacts(item);
  const vars = {
    ...contactVars(shop),
    monthly: monthlyInstallment(card.priceVnd),
    passed: item.inspection?.passedCount,
    total: item.inspection?.totalCount,
    date: item.inspection ? formatDate(item.inspection.checkedAt) : undefined,
  };

  return (
    <div className="buy">
      <p className="buy-crumb">
        <Link href={`/dan?category=${card.categorySlug}`} className="link">
          {card.categoryName}
        </Link>
        {card.brandName && <span>{card.brandName}</span>}
      </p>
      <h1>{card.title}</h1>

      <p className="buy-price">
        <b>{formatVnd(card.priceVnd)}</b>
        {off && (
          <>
            <s>{formatVnd(card.compareAtPriceVnd)}</s>
            <span>giảm {off}%</span>
          </>
        )}
      </p>
      {!sold && text.installmentLine && (
        <p className="muted">
          <RichText text={text.installmentLine} vars={vars} />
        </p>
      )}

      {card.conditionGrade && (
        <p className="buy-grade">
          <ConditionBadge grade={card.conditionGrade} />
          <Link href="/thang-tinh-trang" className="link">
            Mức này nghĩa là gì?
          </Link>
        </p>
      )}

      {facts.length > 0 && (
        <dl className="buy-facts">
          {facts.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      )}

      {sold || reserved ? (
        <div className="notice">
          <b>{sold ? text.soldTitle : text.reservedTitle}</b>
          <br />
          <RichText text={sold ? text.soldBody : text.reservedBody} vars={vars} />
        </div>
      ) : (
        text.availableLine && (
          <p className="buy-line">
            <IconCheck />
            <span>
              <RichText text={text.availableLine} vars={vars} />
            </span>
          </p>
        )
      )}
      {item.inspection && (
        <p className="buy-line">
          <IconCheck />
          <span>
            <b>{text.inspectionBoxTitle}.</b> <RichText text={text.inspectionBoxBody} vars={vars} />
          </span>
        </p>
      )}

      {!sold && (
        <div className="buy-actions">
          {zalo && (
            <ZaloButton
              href={zalo}
              message={`Chào shop, mình muốn hỏi cây ${itemRef}`}
              className="btn btn-zalo buy-main"
            >
              Nhắn Zalo hỏi cây này
            </ZaloButton>
          )}
          {zalo && card.acceptsOffers && !reserved && (
            <ZaloButton
              href={zalo}
              message={`Chào shop, mình muốn trả giá cây ${itemRef}\nGiá mình đề nghị: `}
              className="btn btn-alt"
            >
              Trả giá
            </ZaloButton>
          )}
          {tel && (
            <a href={tel} className="btn btn-alt">
              Gọi {shop.phone}
            </a>
          )}
        </div>
      )}
      {card.acceptsOffers && !sold && text.offerHint && (
        <p className="field-hint">
          <RichText text={text.offerHint} vars={vars} />
        </p>
      )}

      {promises.length > 0 && (
        <ul className="buy-promises">
          {promises.map((promise, i) => {
            const Icon = PROMISE_ICON[promise.icon] ?? IconTruck;
            return (
              <li key={i}>
                <Icon />
                <span>{fillPlaceholders(promise.text, shop)}</span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

/** "Khuyết điểm của đúng cây này": cam kết hoàn tiền dựa vào danh sách này. */
export function FlawList({
  flaws,
  grade,
  text,
}: {
  flaws: FlawView[];
  grade: ItemDetail['card']['conditionGrade'];
  text: ProductPage;
}) {
  return (
    <section className="band-tone">
      <div className="container flaw-section">
        <div className="flaw-lead">
          <h2>{text.flawsTitle}</h2>
          {text.flawsBody && (
            <p>
              <RichText text={text.flawsBody} />
            </p>
          )}
          <ConditionBadge grade={grade} label={grade ? `Xếp mức: ${GRADE_LABEL[grade]}` : undefined} />
        </div>

        {flaws.length === 0 ? (
          <p className="buy-line">
            <IconCheck />
            <span>{text.flawsNone}</span>
          </p>
        ) : (
          <div className="flaws">
            {flaws.map((flaw) => (
              <figure key={flaw.id}>
                {flaw.photoUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={flaw.photoUrl} alt={`Ảnh cận khuyết điểm: ${flaw.title}`} loading="lazy" />
                )}
                <figcaption>
                  <b>{flaw.title}</b>
                  {flaw.description && (
                    <p>
                      <RichText text={flaw.description} />
                    </p>
                  )}
                </figcaption>
              </figure>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export function InspectionChecklist({
  inspection,
  text,
}: {
  inspection: InspectionView;
  text: ProductPage;
}) {
  // Nhóm lấy thẳng từ dữ liệu phiếu (cột group_name), không nhóm cứng ở frontend:
  // phiếu đã ký giữ nguyên cách nhóm lúc ký, kể cả sau này mẫu có đổi.
  const groups: { title: string; checks: InspectionView['checks'] }[] = [];
  for (const check of inspection.checks) {
    const title = check.groupName || 'Khác';
    const existing = groups.find((g) => g.title === title);
    if (existing) existing.checks.push(check);
    else groups.push({ title, checks: [check] });
  }

  return (
    <section className="band-green on-green">
      <div className="container">
        <div className="lead-split">
          <h2>{text.inspectionTitle}</h2>
          <div>
            <p>
              <b>
                Đạt {inspection.passedCount}/{inspection.totalCount} điểm, kiểm ngày {formatDate(inspection.checkedAt)}.
              </b>{' '}
              <RichText text={text.inspectionBody} />
            </p>
            {inspection.note && (
              <p>
                <b>Ghi chú của kỹ thuật viên:</b> {inspection.note}
              </p>
            )}
          </div>
        </div>

        <div className="checks">
          {groups.map((group) => (
            <div key={group.title}>
              <h3>{group.title}</h3>
              <ul>
                {group.checks.map((check) => (
                  <li key={check.code} className={check.passed ? undefined : 'is-failed'}>
                    {check.passed ? <IconCheck /> : <IconCross size={18} />}
                    <span>
                      {check.label}
                      {!check.passed && <small>Chưa đạt{check.note ? `: ${check.note}` : ''}</small>}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function SpecTable({ item }: { item: ItemDetail }) {
  const rows: [string, string][] = [
    ...(item.modelName !== item.card.title ? ([['Model', item.modelName]] as [string, string][]) : []),
    ...(item.card.brandName ? ([['Hãng', item.card.brandName]] as [string, string][]) : []),
    ['Loại', item.card.categoryName],
    ['SKU', item.card.sku],
    ...(item.serialNo ? ([['Số serial', item.serialNo]] as [string, string][]) : []),
    ...(item.card.conditionGrade
      ? ([['Tình trạng', GRADE_LABEL[item.card.conditionGrade]]] as [string, string][])
      : []),
    ...ownFacts(item),
    ...Object.entries(item.specs),
  ];

  return (
    <table className="spec-table">
      <tbody>
        {rows.map(([label, value]) => (
          <tr key={label}>
            <th scope="row">{label}</th>
            <td>{value}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
