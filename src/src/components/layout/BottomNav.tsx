"use client";

import * as React from "react";
import { Home, Grid2X2, Package, ShoppingBag } from "lucide-react";
import { NavLink } from "./NavLink";

interface BottomNavProps {
  cartCount?: number;
}

const navItems = [
  { href: "/", label: "Beranda", Icon: Home },
  { href: "/produk", label: "Katalog", Icon: Grid2X2 },
  { href: "/paket", label: "Paket Hemat", Icon: Package },
];

export function BottomNav({ cartCount = 0 }: BottomNavProps) {
  const [pop, setPop] = React.useState(false);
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

  return (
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
      </div>
    </nav>
  );
}
