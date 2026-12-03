"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Package, ChevronLeft, LogOut, Menu, X, ClipboardList, SlidersHorizontal, ShoppingBag, UserCog, Users } from "lucide-react";
import { adminNav, type AdminNavItem } from "@/lib/admin-nav";
import { isNavActive } from "@/components/layout/NavLink";
import { ThemeToggle } from "@/components/layout/ThemeToggle";
import { signOutAction } from "@/app/actions/auth";
import { cn } from "@/lib/utils";

const ICONS = {
  Package,
  ClipboardList,
  SlidersHorizontal,
  ShoppingBag,
  UserCog,
  Users,
} satisfies Record<AdminNavItem["icon"], typeof Package>;

export interface AdminSidebarProps {
  perluDicek?: number;
}

export function AdminSidebar({ perluDicek = 0 }: AdminSidebarProps) {
  const pathname = usePathname();
  const [open, setOpen] = React.useState(false);
  const [keluar, setKeluar] = React.useState(false);
  const drawerRef = React.useRef<HTMLElement>(null);
  const toggleRef = React.useRef<HTMLButtonElement>(null);

  React.useEffect(() => {
    if (!open) return;
    const lamaOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    drawerRef.current
      ?.querySelector<HTMLElement>("a[href], button:not([disabled]), input, [tabindex]:not([tabindex='-1'])")
      ?.focus();
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        toggleRef.current?.focus();
        return;
      }
      if (event.key !== "Tab" || !drawerRef.current) return;
      const item = Array.from(
        drawerRef.current.querySelectorAll<HTMLElement>(
          "a[href], button:not([disabled]), input, [tabindex]:not([tabindex='-1'])"
        )
      );
      if (item.length === 0) return;
      const pertama = item[0];
      const terakhir = item[item.length - 1];
      if (event.shiftKey && document.activeElement === pertama) {
        event.preventDefault();
        terakhir.focus();
      } else if (!event.shiftKey && document.activeElement === terakhir) {
        event.preventDefault();
        pertama.focus();
      }
    }
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = lamaOverflow;
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setKeluar(true);
  }

  return (
    <>
      <header className="sticky top-0 z-40 flex h-[calc(3.5rem+env(safe-area-inset-top))] shrink-0 items-center border-b border-line bg-surface px-4 pt-[env(safe-area-inset-top)] lg:hidden">
        <button
          ref={toggleRef}
          type="button"
          onClick={() => setOpen(true)}
          className="btn-interaktif ml-1 inline-flex h-10 w-10 items-center justify-center rounded-lg border border-line text-fg"
          aria-label="Buka menu admin"
          aria-controls="admin-drawer"
          aria-expanded={open}
        >
          <Menu className="h-5 w-5" />
        </button>
        <h1 className="text-body flex-1 truncate font-semibold text-fg">Panel Admin</h1>
        <ThemeToggle />
      </header>
      {open && (
        <button type="button" aria-label="Tutup menu" onClick={() => setOpen(false)} className="fixed inset-0 z-40 bg-scrim/60 lg:hidden" />
      )}

      <aside
        id="admin-drawer"
        ref={drawerRef}
        aria-label="Menu admin"
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-72 max-w-[85vw] flex-col border-r border-line bg-surface pt-[env(safe-area-inset-top)] transition-transform duration-150",
          "lg:static lg:z-auto lg:w-60 lg:min-h-dvh lg:max-w-none lg:translate-x-0 lg:pt-0",
          open ? "translate-x-0" : "-translate-x-full max-lg:invisible"
        )}
      >
        <div className="flex h-16 shrink-0 items-center justify-between border-b border-line px-4">
          <Link href="/admin" onClick={() => setOpen(false)} className="flex items-center gap-2">
            <Package className="h-5 w-5 text-primary" />
            <span className="text-body font-semibold text-fg">rensth</span>
            <span className="text-[10px] font-semibold uppercase tracking-wide text-muted">Panel Admin</span>
          </Link>
          <button type="button" onClick={() => setOpen(false)} aria-label="Tutup menu" className="btn-interaktif inline-flex h-10 w-10 items-center justify-center rounded-lg text-muted lg:hidden">
            <X className="h-5 w-5" />
          </button>
        </div>
        <nav className="flex-1 space-y-5 overflow-y-auto p-4">
          {adminNav.map((group) => (
            <div key={group.label}>
              <p className="mb-1 px-2 text-[10px] font-semibold uppercase tracking-wide text-muted">{group.label}</p>
              <ul className="space-y-0.5">
                {group.items.map((item: AdminNavItem) => {
                  const Icon = ICONS[item.icon];
                  const aktif = item.exact
                    ? pathname === item.href
                    : isNavActive(pathname, item.href);
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={() => setOpen(false)}
                        aria-current={aktif ? "page" : undefined}
                        style={{ borderLeft: aktif ? "3px solid var(--theme-primary)" : "3px solid transparent" }}
                        className={cn(
                          "flex h-10 items-center gap-2 rounded-lg px-2 text-caption transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
                          aktif
                            ? "bg-primary-soft text-primary font-semibold"
                            : "text-body text-fg hover:bg-surface-2"
                        )}
                      >
                        {Icon ? <Icon className="h-4 w-4 shrink-0" /> : null}
                        <span className="flex-1 truncate text-left">{item.label}</span>
                        {item.href === "/admin/pesanan" && perluDicek > 0 ? (
                          <span className="rounded-full bg-warning-soft px-1.5 py-0.5 text-[10px] font-semibold text-warning">{perluDicek}</span>
                        ) : null}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>
        <div className="shrink-0 space-y-2 border-t border-line p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] lg:pb-4">
          <Link href="/" onClick={() => setOpen(false)} className="btn-interaktif flex h-10 items-center gap-2 rounded-lg text-caption font-medium text-muted hover:bg-surface-2">
            <ChevronLeft className="h-4 w-4" /> Lihat toko
          </Link>
          <form action={signOutAction} onSubmit={handleSubmit}>
            <button type="submit" disabled={keluar} className="btn-interaktif flex h-10 w-full items-center gap-2 rounded-lg text-caption font-medium text-danger hover:bg-danger-soft disabled:opacity-50">
              <LogOut className="h-4 w-4" /> {keluar ? "Keluar..." : "Keluar"}
            </button>
          </form>
        </div>
      </aside>
    </>
  );
}