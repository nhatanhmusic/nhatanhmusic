import Link from 'next/link';
import { MobileMenu } from './MobileMenu';
import { buildNav } from '@/lib/nav';
import { RichText } from '@/lib/richtext';
import { getCategories, getFilters, getSettings } from '@/lib/server/public';
import { SHOP } from '@/lib/shop';
import { telUrl, zaloUrl } from '@/lib/zalo';
import {
  IconArrowRight,
  IconCheck,
  IconChevronDown,
  IconSearch,
  IconStar,
} from './Icons';

/** Thanh tiện ích trên cùng — design/screens/trang-chu.html */
export async function UtilityBar() {
  const { shop_contact: shop } = await getSettings();
  const tel = telUrl(shop);

  return (
    <div className="utility-bar">
      <div className="container">
        {shop.rating ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <IconStar size={14} color="#D4B784" />
            <b>{shop.rating}/5</b>
            {shop.reviewCount && <span>· {shop.reviewCount} đánh giá Google</span>}
          </div>
        ) : (
          <span className="utility-name">{SHOP.name}</span>
        )}
        <div className="utility-info">
          {tel ? (
            <a href={tel}>Hotline &amp; Zalo: {shop.phone}</a>
          ) : (
            <span>Hotline &amp; Zalo: {shop.phone}</span>
          )}
          <span className="utility-hours">{shop.hours}</span>
          <Link href="/admin" rel="nofollow" className="utility-admin">
            Đăng nhập admin
          </Link>
        </div>
      </div>
    </div>
  );
}

export async function SiteHeader({ activeNav }: { activeNav?: string }) {
  // Menu dựng từ danh mục và hãng có thật trong database (xem lib/nav.ts).
  const [categories, filters, { shop_contact: shop, collaborator }] = await Promise.all([
    getCategories(),
    getFilters(),
    getSettings(),
  ]);
  const zalo = zaloUrl(shop);
  const nav = buildNav(categories, filters);
  // Xóa trắng chữ trên nút trong admin là ẩn nút.
  const collab = collaborator.navLabel ? { label: collaborator.navLabel, href: '/cong-tac-vien' } : null;

  return (
    <header className="site-header">
      <div className="container">
        <Link href="/" aria-label={SHOP.name}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/assets/logo-round.png" alt={SHOP.name} className="site-logo" />
        </Link>

        <nav className="site-nav" aria-label="Điều hướng chính">
          {nav.map((item) =>
            item.columns ? (
              /* Mở bằng cả rê chuột lẫn phím Tab — :hover và :focus-visible trong
                 globals.css, không cần JavaScript nên menu chạy ngay khi tải trang. */
              <div className="navitem" key={item.label}>
                <Link
                  href={item.href}
                  className={`navlink navlink-trigger${activeNav === item.label ? ' navlink-active' : ''}`}
                  aria-haspopup="true"
                >
                  {item.label}
                  <IconChevronDown />
                </Link>

                <div className="dropdown" role="group" aria-label={item.label}>
                  <div className="dropdown-inner">
                    <div
                      className="dropdown-cols"
                      style={{
                        gridTemplateColumns: `repeat(${item.columns.length}, minmax(150px, 1fr))`,
                      }}
                    >
                      {item.columns.map((col) => (
                        <div className="dropdown-col" key={col.title}>
                          <span className="dropdown-title">{col.title}</span>
                          {col.links.map((link) => (
                            <Link
                              key={link.href + link.label}
                              href={link.href}
                              className="dropdown-link"
                            >
                              {link.label}
                              {link.count !== undefined && (
                                <span className="dropdown-count">{link.count}</span>
                              )}
                            </Link>
                          ))}
                        </div>
                      ))}
                    </div>

                    {item.footerLink && (
                      <Link href={item.footerLink.href} className="dropdown-footer">
                        {item.footerLink.label}
                        <IconArrowRight size={14} color="var(--color-brass)" />
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <Link
                key={item.label}
                href={item.href}
                className={`navlink${activeNav === item.label ? ' navlink-active' : ''}`}
              >
                {item.label}
              </Link>
            ),
          )}
          {collab && (
            <Link href={collab.href} className="navlink navlink-outline">
              {collab.label}
            </Link>
          )}
        </nav>

        <div style={{ flexGrow: 1 }} />

        <form className="header-search" action="/dan" role="search">
          <IconSearch />
          <input type="search" name="q" placeholder="Tìm tên đàn, hãng…" aria-label="Tìm sản phẩm" />
        </form>

        {zalo && (
          <div className="header-actions">
            <a href={zalo} target="_blank" rel="noopener noreferrer" className="btn btn-brass btn-sm">
              Nhắn Zalo
            </a>
          </div>
        )}

        <MobileMenu nav={collab ? [...nav, collab] : nav} />
      </div>
    </header>
  );
}

export async function TrustStrip() {
  const { trust_points: points } = await getSettings();
  if (points.length === 0) return null;

  return (
    <div className="trust-strip">
      <div className="container">
        {points.map((point) => (
          <span className="trust" key={point}>
            <IconCheck />
            {point}
          </span>
        ))}
      </div>
    </div>
  );
}

export async function SiteFooter() {
  const { shop_contact: shop, footer } = await getSettings();
  const tel = telUrl(shop);
  const columns = footer.columns ?? [];

  return (
    <footer className="site-footer">
      <div
        className="container footer-grid"
        style={{ '--footer-cols': columns.length } as React.CSSProperties}
      >
        <div className="footer-col">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/assets/logo-round.png" alt={SHOP.name} style={{ width: 88, height: 88 }} />
          <p style={{ fontSize: 'var(--text-base)', lineHeight: 1.7 }}>
            <RichText text={footer.tagline} />
            <br />
            {shop.address}
            <br />
            {shop.hours} · Hotline {tel ? <a href={tel}>{shop.phone}</a> : shop.phone}
          </p>
        </div>

        {columns.map((col, i) => (
          <div className="footer-col" key={i}>
            <span className="footer-head">{col.title}</span>
            {col.links.map((link, j) => (
              <Link key={j} href={link.href}>
                {link.label}
              </Link>
            ))}
            {i === columns.length - 1 && footer.privacyNote && (
              <p style={{ fontSize: 'var(--text-sm)', paddingTop: 'var(--sp-2)' }}>
                <RichText text={footer.privacyNote} />
              </p>
            )}
          </div>
        ))}
      </div>

      <div className="container">
        <div className="footer-bottom">
          <span>
            © {new Date().getFullYear()} {SHOP.name}
          </span>
          <span>{shop.businessInfo}</span>
          {/* Đã đăng nhập rồi thì vào thẳng trang quản trị, chưa thì /admin tự chuyển sang trang đăng nhập. */}
          <Link href="/admin" rel="nofollow" className="footer-admin">
            Đăng nhập dành cho admin
          </Link>
        </div>
      </div>
    </footer>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  href,
  linkLabel,
}: {
  eyebrow?: string;
  title: string;
  href?: string;
  linkLabel?: string;
}) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'flex-end',
        justifyContent: 'space-between',
        gap: 'var(--sp-6)',
        paddingBottom: 22,
        flexWrap: 'wrap',
      }}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-2)' }}>
        {eyebrow && <span className="eyebrow">{eyebrow}</span>}
        <h2 style={{ fontSize: 'var(--h2)', fontWeight: 700 }}>{title}</h2>
      </div>
      {href && linkLabel && (
        <Link href={href} style={{ fontSize: 'var(--text-base)', fontWeight: 600, paddingBottom: 6 }}>
          {linkLabel} <IconArrowRight size={14} />
        </Link>
      )}
    </div>
  );
}
