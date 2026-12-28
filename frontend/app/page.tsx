import Link from 'next/link';
import { ItemCard } from '@/components/catalog/ItemCard';
import {
  CoursesSection,
  GradesSection,
  ReviewsSection,
  SellSection,
  ServicesSection,
} from '@/components/site/Sections';
import { SectionHeading, SiteFrame, TrustStrip } from '@/components/ui/SiteChrome';
import { guitarSvg } from '@/lib/guitar-art';
import { RichBlock, fill } from '@/lib/richtext';
import { getFilters, getItems, getSettings } from '@/lib/server/public';
import { zaloUrl } from '@/lib/zalo';

// Nội dung sửa ở /admin/noi-dung, đàn sửa ở /admin/dan.
export const revalidate = 30;

/** Đủ cho một ô lớn chiếm 4 ô và 8 ô nhỏ, vừa khít 3 hàng. */
const NEWEST = 9;

/** Đường dẫn /media là hình vẽ thay ảnh, không được ghi là ảnh chụp tại shop. */
const hasPhoto = (url?: string | null) => Boolean(url && !new URL(url, 'http://x').pathname.startsWith('/media/'));

const HERO_GUITAR = guitarSvg({
  body: '#F4F6F2',
  guard: '#2F6245',
  neck: '#F4BE3F',
  metal: '#C9D3CB',
  dark: '#14281C',
});

export default async function HomePage() {
  const [newest, { brands }, settings] = await Promise.all([
    getItems({ size: NEWEST, sort: 'newest' }),
    getFilters(),
    getSettings(),
  ]);

  const { home_hero: hero, shop_contact: shop } = settings;
  const sec = settings.home_sections;
  const zalo = zaloUrl(shop);
  const items = newest.content;
  const lead = items.length >= 5;

  return (
    <SiteFrame trust={false}>
      <section className="hero on-green">
        <div className="container">
          <h1>
            {hero.titleLine1}
            {hero.titleLine2 && ` ${hero.titleLine2}`}
          </h1>
          <div className="hero-row">
            {hero.body && <RichBlock text={hero.body} className="hero-body" />}
            <div className="hero-side">
              <div className="hero-actions">
                <Link href={hero.primaryHref} className="btn btn-zalo">
                  {hero.primaryLabel}
                </Link>
                {hero.secondaryLabel && (
                  <Link href={hero.secondaryHref} className="btn btn-alt">
                    {hero.secondaryLabel}
                  </Link>
                )}
              </div>
              {hero.eyebrow && <p>{hero.eyebrow}</p>}
            </div>
          </div>
        </div>
        <svg
          className="hero-guitar"
          viewBox="0 0 1600 560"
          aria-hidden
          dangerouslySetInnerHTML={{ __html: HERO_GUITAR }}
        />
      </section>

      <TrustStrip />

      <section className="container section">
        <SectionHeading
          title={sec.newest.title}
          href="/dan"
          linkLabel={items.length > 0 ? fill(sec.newest.linkLabel ?? '', { count: newest.totalElements }) : undefined}
        />
        {brands.length > 0 && (
          <nav className="brand-row" aria-label={sec.brands.title}>
            <span>{sec.brands.title}</span>
            {brands.map((brand) => (
              <Link key={brand.value} href={`/dan?brand=${brand.value}`} className="pill">
                {brand.label}
              </Link>
            ))}
          </nav>
        )}
        {items.length > 0 ? (
          <div className={`item-grid${lead ? ' item-grid-lead' : ''}`}>
            {items.map((item, i) => (
              <ItemCard key={item.id} item={item} badge={lead && i === 0 && hasPhoto(item.mainPhotoUrl) ? hero.photoBadge : undefined} />
            ))}
          </div>
        ) : (
          <div className="empty">
            <b>{sec.newest.emptyTitle}</b>
            <span>{sec.newest.emptyBody}</span>
            {zalo && (
              <a href={zalo} target="_blank" rel="noopener noreferrer" className="btn btn-zalo">
                Nhắn Zalo cho shop
              </a>
            )}
          </div>
        )}
      </section>

      <GradesSection settings={settings} />
      <ServicesSection settings={settings} />
      <SellSection settings={settings} />
      <CoursesSection settings={settings} />

      {hero.stats.length > 0 && (
        <section className="container section stats" aria-label="Nhật Anh Music bằng con số">
          {hero.stats.map((stat, i) => (
            <p key={i}>
              <b>{stat.value}</b>
              {stat.label && <span>{stat.label}</span>}
            </p>
          ))}
        </section>
      )}

      <ReviewsSection settings={settings} />
    </SiteFrame>
  );
}
