"use client";

import * as React from "react";
import { Home, Grid2X2, Package, ShoppingBag, User, X } from "lucide-react";
import { NavLink } from "./NavLink";
import { UserNav } from "./UserNav";

interface BottomNavProps {
  cartCount?: number;
  user?: {
    name?: string | null;
    email?: string | null;
    role?: string | null;
  } | null;
}

const navItems = [
  { href: "/", label: "Beranda", Icon: Home },
  { href: "/produk", label: "Katalog", Icon: Grid2X2 },
  { href: "/paket", label: "Paket Hemat", Icon: Package },
];

export function BottomNav({ cartCount = 0, user }: BottomNavProps) {
  const [pop, setPop] = React.useState(false);
  const [sheetOpen, setSheetOpen] = React.useState(false);
  const prevCount = React.useRef(cartCount);

  React.useEffect(() => {
    if (prevCount.current !== cartCount && cartCount > 0) {
      setPop(true);
      const timer = setTimeout(() => setPop(false), 200);
      prevCount.current = cartCount;
      return () => clearTimeout(timer);
    }
    prevCount.current = cartCount;
  }, [cartCount]);

  // Kunci scroll body saat sheet terbuka
  React.useEffect(() => {
    if (sheetOpen) {
      document.body.style.overflow = "hidden";
      return () => { document.body.style.overflow = ""; };
    }
  }, [sheetOpen]);

  return (
    <>
      <nav
        aria-label="Navigasi bawah"
        className="fixed bottom-0 inset-x-0 z-40 bg-surface border-t border-line md:hidden"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        <div className="flex items-stretch h-14">
          {navItems.map(({ href, label, Icon }) => (
            <NavLink
              key={href}
              href={href}
              className="flex-1 flex flex-col items-center justify-center gap-0.5 text-[10px] focus-visible:ring-inset"
              activeClassName="text-primary font-medium"
              inactiveClassName="text-muted hover:text-fg hover:bg-transparent font-medium"
            >
              <Icon className="w-5 h-5" />
              <span>{label}</span>
            </NavLink>
          ))}

          {/* Keranjang dengan badge jumlah */}
          <NavLink
            href="/keranjang"
            aria-label={`Keranjang${cartCount > 0 ? `, ${cartCount} item` : ""}`}
            className="flex-1 flex flex-col items-center justify-center gap-0.5 text-[10px] relative focus-visible:ring-inset"
            activeClassName="text-primary font-medium"
            inactiveClassName="text-muted hover:text-fg hover:bg-transparent font-medium"
          >
            <span className="relative">
              <ShoppingBag className="w-5 h-5" />
              {cartCount > 0 && (
                <span
                  className={`absolute -top-1.5 -right-1.5 min-w-[16px] h-4 px-0.5 bg-promo text-promo-fg text-[9px] font-bold rounded-full flex items-center justify-center leading-none ${
                    pop ? "anim-pop" : ""
                  }`}
                >
                  {cartCount > 99 ? "99+" : cartCount}
                </span>
              )}
            </span>
            <span>Keranjang</span>
          </NavLink>

          {/* Akun — buka sheet */}
          <button
            type="button"
            onClick={() => setSheetOpen(true)}
            className="flex-1 flex flex-col items-center justify-center gap-0.5 text-[10px] focus-visible:ring-inset text-muted font-medium"
            aria-label="Akun"
          >
            <User className="w-5 h-5" />
            <span>Akun</span>
          </button>
        </div>
      </nav>

      {/* Sheet Akun — bottom sheet overlay */}
      {sheetOpen && (
        <div
          className="fixed inset-0 z-50 md:hidden"
          role="dialog"
          aria-label="Menu akun"
        >
          {/* Overlay */}
          <div
            className="absolute inset-0 bg-scrim/40"
            onClick={() => setSheetOpen(false)}
          />
          {/* Panel bawah */}
          <div
            className="absolute bottom-0 inset-x-0 bg-surface rounded-t-2xl border-t border-line p-4 space-y-2"
            style={{ paddingBottom: "calc(1rem + env(safe-area-inset-bottom))" }}
          >
            <div className="flex items-center justify-between pb-2">
              <span className="text-h3 text-fg">Akun</span>
              <button
                type="button"
                onClick={() => setSheetOpen(false)}
                className="h-9 w-9 rounded-[10px] flex items-center justify-center text-muted hover:bg-surface-2 transition-colors"
                aria-label="Tutup menu akun"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <UserNav
              user={user}
              isMobile
              onItemClick={() => setSheetOpen(false)}
            />
          </div>
        </div>
      )}
    </>
  );
}
