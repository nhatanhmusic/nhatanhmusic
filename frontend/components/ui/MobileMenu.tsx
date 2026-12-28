'use client';

import Link from 'next/link';
import { useEffect, useRef } from 'react';
import type { NavEntry } from '@/lib/nav';

/** Menu trên điện thoại. Dùng <details> nên JavaScript chưa tải xong vẫn mở được. */
export function MobileMenu({ nav }: { nav: NavEntry[] }) {
  const ref = useRef<HTMLDetailsElement>(null);
  const close = () => {
    if (ref.current) ref.current.open = false;
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  return (
    <details className="mobile-menu" ref={ref}>
      <summary>Menu</summary>
      <nav aria-label="Menu" onClick={(e) => (e.target as HTMLElement).closest('a') && close()}>
        <form className="header-search" action="/dan" role="search">
          <input type="search" name="q" placeholder="Tìm tên đàn, hãng…" aria-label="Tìm sản phẩm" />
          <button type="submit" className="btn btn-sm">
            Tìm
          </button>
        </form>
        {nav.map((item) => (
          <div key={item.label}>
            <Link href={item.href} className="mobile-menu-main">
              {item.label}
            </Link>
            {item.columns && item.columns[0].links.length > 1 && (
              <div className="mobile-menu-sub">
                {item.columns[0].title === 'Loại đàn' &&
                  item.columns[0].links.map((link) => (
                    <Link key={link.href} href={link.href}>
                      {link.label}
                    </Link>
                  ))}
              </div>
            )}
          </div>
        ))}
      </nav>
    </details>
  );
}
