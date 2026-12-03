"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { Navbar } from "./Navbar";
import { Footer } from "./Footer";
import { BottomNav } from "./BottomNav";

interface StoreChromeProps {
  user?: { name?: string | null; email?: string | null } | null;
  cartCount: number;
  children: ReactNode;
}

export function StoreChrome({ user, cartCount, children }: StoreChromeProps) {
  const pathname = usePathname();
  const diAdmin = pathname.startsWith("/admin");

  return (
    <>
      {!diAdmin && <Navbar user={user} />}
      <main className={diAdmin ? "" : "flex-1 pb-14 md:pb-0"}>{children}</main>
      {!diAdmin && <Footer />}
      {!diAdmin && <BottomNav cartCount={cartCount} user={user} />}
    </>
  );
}
