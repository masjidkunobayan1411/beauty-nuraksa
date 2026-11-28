'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, Search, X } from 'lucide-react';
import { BrandLogo } from '@/components/ui/BrandLogo';
import { PUBLIC_NAV_LINKS } from '@/config/site';

export function PublicNavbar({ brandName = 'TAHURA NURAKSA' }: { brandName?: string }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = React.useState(false);

  React.useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  React.useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  return (
    <header className="sticky top-0 z-50 w-full bg-deep-navy border-b border-on-deep-navy/10 no-print">
      <div className="max-w-7xl mx-auto px-page-margin h-20 flex items-center justify-between gap-gutter-md">
        <Link href="/" className="flex items-center gap-3 shrink-0 min-h-[44px]">
          <BrandLogo size={40} />
          <div className="flex flex-col">
            <span className="font-headline text-title-md text-on-deep-navy tracking-tight leading-none uppercase">
              {brandName}
            </span>
            <span className="font-body text-label-sm text-sage-green hidden sm:block mt-1">
              Lombok Barat, NTB
            </span>
          </div>
        </Link>

        <nav className="hidden lg:flex items-center gap-gutter-md xl:gap-gutter-lg" aria-label="Navigasi utama">
          {PUBLIC_NAV_LINKS.filter((item) => item.href !== '/cek-booking').map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`font-label text-label-lg whitespace-nowrap transition-colors duration-state-change py-2 ${
                  active
                    ? 'text-golden-yellow'
                    : 'text-on-deep-navy/90 hover:text-golden-yellow'
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-gutter-sm shrink-0">
          <Link
            href="/cek-booking"
            aria-label="Cek status booking"
            title="Cek Status Booking"
            className="inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-full bg-on-deep-navy/10 text-on-deep-navy hover:bg-on-deep-navy/20 transition-colors duration-state-change"
          >
            <Search className="w-5 h-5" aria-hidden="true" />
          </Link>

          <Link
            href="/pesan-tiket"
            className="hidden sm:inline-flex items-center justify-center min-h-[44px] rounded-full bg-golden-yellow text-on-golden-yellow px-gutter-lg py-2.5 font-label text-label-lg hover:bg-warm-amber transition-colors duration-state-change whitespace-nowrap"
          >
            Pesan Tiket
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Tutup menu navigasi' : 'Buka menu navigasi'}
            aria-expanded={mobileOpen}
            aria-controls="public-mobile-nav"
            className="lg:hidden inline-flex items-center justify-center min-w-[44px] min-h-[44px] rounded-full bg-on-deep-navy/10 text-on-deep-navy hover:bg-on-deep-navy/20 transition-colors duration-state-change"
          >
            {mobileOpen ? (
              <X className="w-5 h-5" aria-hidden="true" />
            ) : (
              <Menu className="w-5 h-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div
          id="public-mobile-nav"
          className="lg:hidden bg-deep-navy border-t border-on-deep-navy/10 px-page-margin py-gutter-lg"
        >
          <nav className="flex flex-col gap-gutter-sm" aria-label="Navigasi seluler">
            {PUBLIC_NAV_LINKS.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`min-h-[44px] flex items-center px-3 rounded-lg font-label text-label-lg ${
                    active
                      ? 'bg-forest-green text-golden-yellow'
                      : 'text-on-deep-navy/90 hover:bg-on-deep-navy/10'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
            <div className="pt-2 grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm">
              <Link
                href="/pesan-tiket"
                className="min-h-[44px] inline-flex items-center justify-center rounded-full bg-golden-yellow text-on-golden-yellow px-gutter-lg py-2.5 font-label text-label-lg"
              >
                Pesan Tiket Masuk
              </Link>
              <Link
                href="/reservasi-camping"
                className="min-h-[44px] inline-flex items-center justify-center rounded-full border border-on-deep-navy/35 text-on-deep-navy px-gutter-lg py-2.5 font-label text-label-lg"
              >
                Reservasi Lahan Kemah
              </Link>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
