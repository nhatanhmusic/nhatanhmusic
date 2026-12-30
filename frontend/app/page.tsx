import Link from 'next/link';
import { ItemGrid } from '@/components/catalog/ItemCard';
import { IconArrowRight, IconCamera, IconStar } from '@/components/ui/Icons';
import {
  SectionHeading,
  SiteFooter,
  SiteHeader,
  TrustStrip,
  UtilityBar,
} from '@/components/ui/SiteChrome';
import { RichBlock, RichText, fill } from '@/lib/richtext';
import { formatVnd } from '@/lib/format';
import { getFilters, getItems, getSettings } from '@/lib/server/public';
import { zaloUrl } from '@/lib/zalo';

// Nội dung sửa ở /admin/noi-dung, đàn sửa ở /admin/dan.
export const revalidate = 30;

/** Đường dẫn /media/ là ảnh chờ do web tự vẽ. */
const isRealPhoto = (url?: string | null) => Boolean(url && !new URL(url, 'http://x').pathname.startsWith('/media/'));

export default async function HomePage() {
  const [newest, { brands }, settings] = await Promise.all([
    getItems({ size: 8, sort: 'newest' }),
    getFilters(),
    getSettings(),
  ]);

  const hero = settings.home_hero;
  const sec = settings.home_sections;
  const zalo = zaloUrl(settings.shop_contact);
  // Ảnh lớn đầu trang là cây mới nhất đã có ảnh thật. Chưa có thì để logo, không bày khung trống.
  // Ô tự đếm mà kho đang trống thì ẩn, khỏi khoe "0 mẫu đàn".
  const stats = hero.stats.filter((s) => newest.totalElements > 0 || !s.value.includes('{count}'));
  const latest = newest.content.find((item) => isRealPhoto(item.mainPhotoUrl));
  // Đánh giá còn chữ mẫu trong [ngoặc vuông] thì chưa phải của khách thật.
  const reviews = settings.reviews.filter((r) => !/\[[^\]]*\](?!\()/.test(`${r.body} ${r.name} ${r.meta}`));

  return (
    <>
      <UtilityBar />
      <SiteHeader />
      <TrustStrip />

      {/* ══ HERO ══ */}
      <section
        style={{
          borderBottom: '1px solid var(--color-line)',
          background: 'linear-gradient(180deg, var(--color-cream) 0%, var(--color-cream-2) 100%)',
        }}
      >
        <div
          className="container hero-grid"
          style={{
            padding: '66px var(--container-pad) 70px',
            display: 'grid',
            gridTemplateColumns: 'minmax(0,1.05fr) minmax(0,1fr)',
            gap: 60,
            alignItems: 'center',
          }}
        >
          <div
            style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-6)', alignItems: 'flex-start' }}
          >
            {hero.eyebrow && <span className="eyebrow">{hero.eyebrow}</span>}
            <h1 style={{ fontSize: 'var(--h1)', fontWeight: 700, letterSpacing: '-.025em' }}>
              {hero.titleLine1}
              {hero.titleLine2 && (
                <>
                  <br />
                  {hero.titleLine2}
                </>
              )}
            </h1>
            {hero.body && (
              <p style={{ fontSize: 'var(--text-lg)', color: '#4A5850', maxWidth: 540 }}>
                <RichText text={hero.body} />
              </p>
            )}
            <div style={{ display: 'flex', gap: 14, paddingTop: 4, flexWrap: 'wrap' }}>
              <Link href={hero.primaryHref} className="btn">
                {hero.primaryLabel} <IconArrowRight color="var(--color-cream)" />
              </Link>
              {hero.secondaryLabel && (
                <Link href={hero.secondaryHref} className="btn btn-alt">
                  {hero.secondaryLabel}
                </Link>
              )}
            </div>

            {stats.length > 0 && (
              <div
                style={{
                  display: 'flex',
                  gap: 32,
                  paddingTop: 'var(--sp-6)',
                  borderTop: '1px solid var(--color-line)',
                  width: '100%',
                  marginTop: 6,
                  flexWrap: 'wrap',
                }}
              >
                {stats.map((stat, i) => (
                  <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                    <span
                      style={{
                        fontFamily: 'var(--font-display)',
                        fontSize: 25,
                        fontWeight: 700,
                        color: 'var(--color-green)',
                      }}
                    >
                      {fill(stat.value, { count: newest.totalElements })}
                    </span>
                    <span style={{ fontSize: 12.5, color: 'var(--color-muted)' }}>{stat.label}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div style={{ position: 'relative' }}>
            <div
              className="media hero-photo"
              style={{ border: '1px solid var(--color-line)', borderRadius: 'var(--radius-md)' }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={latest?.mainPhotoUrl ?? '/assets/logo-round.png'}
                alt={latest ? `${latest.title} — ảnh chụp tại shop` : 'Logo Nhật Anh Music Gear & Service'}
                style={latest ? undefined : { objectFit: 'contain', padding: 40 }}
              />
            </div>
            {latest && (
              <Link href={`/dan/${latest.slug}`} className="hero-item">
                <span>
                  <i>{latest.title}</i>
                  <b>{formatVnd(latest.priceVnd)}</b>
                  <IconArrowRight size={15} />
                </span>
              </Link>
            )}
            {latest && hero.photoBadge && (
              <div
                style={{
                  position: 'absolute',
                  left: 16,
                  top: 16,
                  background: 'var(--color-green-dark)',
                  color: 'var(--color-cream)',
                  borderRadius: 'var(--radius)',
                  padding: '8px 12px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  fontSize: 12.5,
                  fontWeight: 600,
                }}
              >
                <IconCamera />
                {hero.photoBadge}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ══ MUA THEO HÃNG ══ */}
      {brands.length > 0 && (
        <section className="container" style={{ padding: '44px var(--container-pad) 0' }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingBottom: 18,
            }}
          >
            <h2 style={{ fontSize: 'var(--h3)', fontWeight: 600 }}>{sec.brands.title}</h2>
          </div>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))',
              gap: 12,
            }}
          >
            {brands.map((brand) => (
              <Link
                key={brand.value}
                href={`/dan?brand=${brand.value}`}
                className="card"
                style={{
                  height: 56,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontFamily: 'var(--font-display)',
                  fontSize: 16,
                  fontWeight: 600,
                  color: 'var(--color-ink-2)',
                  borderRadius: 'var(--radius)',
                }}
              >
                {brand.label}
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* ══ ĐÀN MỚI VỀ ══ */}
      <section className="container" style={{ padding: '52px var(--container-pad) 0' }}>
        <SectionHeading
          eyebrow={sec.newest.eyebrow}
          title={sec.newest.title}
          href={newest.content.length > 0 ? '/dan' : undefined}
          linkLabel={fill(sec.newest.linkLabel ?? '', { count: newest.totalElements })}
        />
        {newest.content.length > 0 ? (
          <>
            <ItemGrid items={newest.content} columns={4} />
            {newest.totalElements > newest.content.length && (
              <div style={{ display: 'flex', justifyContent: 'center', paddingTop: 28 }}>
                <Link href="/dan" className="btn btn-alt">
                  Xem tất cả {newest.totalElements} mẫu <IconArrowRight />
                </Link>
              </div>
            )}
          </>
        ) : (
          <div className="empty">
            <b>{sec.newest.emptyTitle}</b>
            <span style={{ color: 'var(--color-muted)' }}>{sec.newest.emptyBody}</span>
            {zalo && (
              <a href={zalo} target="_blank" rel="noopener noreferrer" className="btn btn-brass btn-sm">
                Nhắn Zalo cho shop
              </a>
            )}
          </div>
        )}
      </section>

      {/* ══ ĐÁNH GIÁ ══ */}
      {reviews.length > 0 && (
        <section className="container" style={{ padding: '60px var(--container-pad) 66px' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, paddingBottom: 24 }}>
            <span className="eyebrow">{sec.reviews.eyebrow}</span>
            <h2 style={{ fontSize: 'var(--h2)', fontWeight: 700 }}>{sec.reviews.title}</h2>
          </div>
          <div className="grid-3">
            {reviews.map((review, i) => (
              <div key={i} className="card" style={{ padding: 26, display: 'flex', flexDirection: 'column', gap: 13 }}>
                <div style={{ display: 'flex', gap: 3 }}>
                  {Array.from({ length: Math.max(1, Math.min(5, review.rating)) }).map((_, s) => (
                    <IconStar key={s} />
                  ))}
                </div>
                <div style={{ fontSize: 15, color: 'var(--color-ink-2)' }}>
                  <RichBlock text={review.body} />
                </div>
                <div style={{ marginTop: 'auto', paddingTop: 10, display: 'flex', flexDirection: 'column' }}>
                  <span style={{ fontWeight: 600, fontSize: 'var(--text-base)' }}>{review.name}</span>
                  <span style={{ fontSize: 12.5, color: 'var(--color-muted)' }}>{review.meta}</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ══ DẢI THƯƠNG HIỆU ══ */}
      <section className="container" style={{ padding: '64px var(--container-pad) 56px' }}>
        <div
          style={{
            borderTop: '1px solid var(--color-line)',
            borderBottom: '1px solid var(--color-line)',
            padding: '44px 0',
            display: 'flex',
            justifyContent: 'center',
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/assets/logo-banner.png"
            alt="Nhật Anh — Music Gear & Service"
            style={{ width: 640, maxWidth: '100%' }}
          />
        </div>
      </section>


      <SiteFooter />
    </>
  );
}
