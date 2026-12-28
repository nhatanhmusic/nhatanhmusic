import Link from 'next/link';
import { buildNav } from '@/lib/nav';
import { RichText } from '@/lib/richtext';
import { getCategories, getFilters, getSettings } from '@/lib/server/public';
import { SHOP } from '@/lib/shop';
import { telUrl, zaloUrl } from '@/lib/zalo';
import { IconArrowRight, IconCheck, IconChevronDown, IconSearch } from './Icons';
import { MobileMenu } from './MobileMenu';

/** Khung chung của mọi trang khách: đầu trang, nội dung, cam kết, chân trang. */
export function SiteFrame({ children, trust = true }: { children: React.ReactNode; trust?: boolean }) {
  return (
    <>
      <a href="#noi-dung" className="skip-link">
        Tới nội dung chính
      </a>
      <SiteHeader />
      <main id="noi-dung">{children}</main>
      {trust && <TrustStrip />}
      <SiteFooter />
    </>
  );
}

async function SiteHeader() {
  // Menu dựng từ danh mục và hãng có thật trong database (xem lib/nav.ts).
  const [categories, filters, { shop_contact: shop }] = await Promise.all([
    getCategories(),
    getFilters(),
    getSettings(),
  ]);
  const zalo = zaloUrl(shop);
  const nav = buildNav(categories, filters);

  return (
    <header className="site-header">
      <div className="container">
        <Link href="/" className="site-brand" aria-label={`${SHOP.name}, về trang chủ`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/assets/logo-sm.png" alt="" width={52} height={52} />
          <span>Nhật Anh</span>
        </Link>

        <nav className="site-nav" aria-label="Điều hướng chính">
          {nav.map((item) =>
            item.columns ? (
              /* Mở bằng cả rê chuột lẫn phím Tab (:hover và :focus-within trong
                 site.css), không cần JavaScript nên menu chạy ngay khi tải trang. */
              <div className="navitem" key={item.label}>
                <Link href={item.href} className="navlink" aria-haspopup="true">
                  {item.label}
                  <IconChevronDown />
                </Link>

                <div className="dropdown" role="group" aria-label={item.label}>
                  <div className="dropdown-inner">
                    <div className="dropdown-cols">
                      {item.columns.map((col) => (
                        <div className="dropdown-col" key={col.title}>
                          <span className="dropdown-title">{col.title}</span>
                          {col.links.map((link) => (
                            <Link key={link.href + link.label} href={link.href} className="dropdown-link">
                              {link.label}
                              {link.count !== undefined && <span className="count">{link.count}</span>}
                            </Link>
                          ))}
                        </div>
                      ))}
                    </div>

                    {item.footerLink && (
                      <Link href={item.footerLink.href} className="dropdown-footer">
                        {item.footerLink.label}
                        <IconArrowRight size={16} />
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <Link key={item.label} href={item.href} className="navlink">
                {item.label}
              </Link>
            ),
          )}
        </nav>

        <form className="header-search" action="/dan" role="search">
          <IconSearch />
          <input type="search" name="q" placeholder="Tìm đàn…" aria-label="Tìm sản phẩm" />
        </form>

        {zalo && (
          <a href={zalo} target="_blank" rel="noopener noreferrer" className="btn btn-zalo btn-sm">
            Nhắn Zalo
          </a>
        )}
        <MobileMenu nav={nav} />
      </div>
    </header>
  );
}

export async function TrustStrip() {
  const { trust_points: points } = await getSettings();
  if (points.length === 0) return null;

  return (
    <div className="trust-strip">
      <ul className="container">
        {points.map((point) => (
          <li key={point}>
            <IconCheck />
            {point}
          </li>
        ))}
      </ul>
    </div>
  );
}

async function SiteFooter() {
  const { shop_contact: shop, footer, placeholder_pages: pages } = await getSettings();
  const zalo = zaloUrl(shop);
  const tel = telUrl(shop);

  return (
    <footer className="site-footer on-green">
      <div className="container footer-contact">
        <div>
          <h2>{pages.contactTitle ?? 'Liên hệ trực tiếp'}</h2>
          <p className="footer-address">
            {shop.address}
            <br />
            Mở cửa {shop.hours}
          </p>
          {shop.rating && shop.reviewCount && (
            <p>
              {shop.rating}/5 từ {shop.reviewCount} đánh giá Google
            </p>
          )}
        </div>
        <div className="footer-actions">
          {zalo && (
            <a href={zalo} target="_blank" rel="noopener noreferrer" className="btn btn-zalo">
              Nhắn Zalo cho shop
            </a>
          )}
          {tel && (
            <a href={tel} className="btn btn-alt">
              Gọi {shop.phone}
            </a>
          )}
        </div>
      </div>

      <div className="container footer-grid">
        <div className="footer-about">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/assets/logo-round.png" alt={SHOP.name} width={148} height={148} loading="lazy" />
          <p>
            <RichText text={footer.tagline} />
          </p>
        </div>
        {(footer.columns ?? []).map((col, i) => (
          <div className="footer-col" key={i}>
            <h3>{col.title}</h3>
            {col.links.map((link, j) => (
              <Link key={j} href={link.href}>
                {link.label}
              </Link>
            ))}
          </div>
        ))}
      </div>

      <div className="container footer-bottom">
        <p>
          <RichText text={footer.privacyNote} />
        </p>
        <span>
          © {new Date().getFullYear()} {SHOP.name}
          {shop.businessInfo && <> · {shop.businessInfo}</>}
        </span>
        <Link href="/admin" rel="nofollow">
          Dành cho admin
        </Link>
      </div>
    </footer>
  );
}

export function SectionHeading({ title, href, linkLabel }: { title: string; href?: string; linkLabel?: string }) {
  return (
    <div className="section-head">
      <h2>{title}</h2>
      {href && linkLabel && (
        <Link href={href} className="link">
          {linkLabel}
        </Link>
      )}
    </div>
  );
}
