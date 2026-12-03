"use client";

import * as React from "react";
import Link from "next/link";
import { Carrot, ShoppingBag } from "lucide-react";
import { UserNav } from "./UserNav";
import { ThemeToggle } from "./ThemeToggle";
import { NavLink } from "./NavLink";
import { SearchBar } from "@/components/catalog/SearchBar";

interface NavbarProps {
  user?: {
    name?: string | null;
    email?: string | null;
  } | null;
}

export function Navbar({ user }: NavbarProps) {
  return (
    <header className="sticky top-0 z-40 bg-bg border-b border-line">
      {/* ── Baris atas: logo + nav desktop + aksi ── */}
      <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between gap-3">
        {/* Logo */}
        <Link
          href="/"
          className="flex items-center gap-2 rounded-lg p-1 text-fg hover:text-primary transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary shrink-0"
        >
          <Carrot className="w-5 h-5 text-promo-text shrink-0" />
          <span className="font-heading text-lg font-bold tracking-tight">
            rensth
          </span>
        </Link>

        {/* Desktop: navigasi tengah */}
        <nav className="hidden md:flex items-center gap-1 flex-1 mx-2">
          <NavLink
            href="/"
            className="px-3 py-2 rounded-[10px] text-body"
          >
            Beranda
          </NavLink>
          <NavLink
            href="/produk"
            className="px-3 py-2 rounded-[10px] text-body"
          >
            Katalog
          </NavLink>
          <NavLink
            href="/paket"
            className="px-3 py-2 rounded-[10px] text-body"
          >
            Paket Hemat
          </NavLink>
          <NavLink
            href="/keranjang"
            className="px-3 py-2 rounded-[10px] text-body"
          >
            Keranjang
          </NavLink>
        </nav>

        {/* Kanan: ikon keranjang (mobile) + ThemeToggle + UserNav */}
        <div className="flex items-center gap-1">
          {/* Ikon keranjang — hanya mobile, tautan ke /keranjang */}
          <Link
            href="/keranjang"
            className="md:hidden btn-interaktif relative h-9 w-9 rounded-[10px] bg-surface border border-line flex items-center justify-center text-fg transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            aria-label="Keranjang"
          >
            <ShoppingBag className="w-4 h-4" />
          </Link>
          <ThemeToggle />
          <div className="hidden md:flex">
            <UserNav user={user} />
          </div>
        </div>
      </div>

      {/* ── Baris bawah (hanya mobile): kolom cari ── */}
      <div className="md:hidden px-4 pb-2.5">
        <SearchBar />
      </div>
    </header>
  );
}
