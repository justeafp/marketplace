"use client";

import * as React from "react";
import { signOutAction } from "@/app/actions/auth";
import Link from "next/link";
import { User, LogOut, LogIn, ShoppingBag, Shield } from "lucide-react";

interface UserNavProps {
  user?: {
    name?: string | null;
    email?: string | null;
    role?: string | null;
  } | null;
  isMobile?: boolean;
  onItemClick?: () => void;
}

export function UserNav({ user, isMobile = false, onItemClick }: UserNavProps) {
  // Dinonaktifkan saat form keluar diproses agar tidak terkirim dua kali.
  const [processing, setProcessing] = React.useState(false);

  const isAdmin = user?.role === "ADMIN";

  if (user) {
    if (isMobile) {
      return (
        <div className="space-y-2 pt-2 border-t border-line">
          <div className="flex items-center gap-2 px-2 py-1 text-caption text-muted">
            <User className="w-4 h-4 text-primary" />
            <span className="font-semibold text-fg truncate">
              {user.name || user.email}
            </span>
          </div>

          <div className="flex flex-col space-y-1">
            <Link
              href="/pesanan"
              onClick={onItemClick}
              className="btn-interaktif h-10 px-3 rounded-[10px] text-body font-medium text-fg hover:bg-surface-2 flex items-center gap-2"
            >
              <ShoppingBag className="w-4 h-4 text-muted" />
              <span>Pesanan Saya</span>
            </Link>

            {isAdmin && (
              <>
                <Link
                  href="/admin/pesanan"
                  onClick={onItemClick}
                  className="btn-interaktif h-10 px-3 rounded-[10px] text-body font-medium text-primary hover:bg-primary-soft flex items-center gap-2"
                >
                  <Shield className="w-4 h-4" />
                  <span>Admin Pesanan</span>
                </Link>
                <Link
                  href="/admin/pengiriman"
                  onClick={onItemClick}
                  className="btn-interaktif h-10 px-3 rounded-[10px] text-body font-medium text-primary hover:bg-primary-soft flex items-center gap-2"
                >
                  <Shield className="w-4 h-4" />
                  <span>Pengaturan Pengiriman</span>
                </Link>
              </>
            )}
          </div>

          <form
            action={signOutAction}
            onSubmit={() => {
              if (onItemClick) onItemClick();
              setProcessing(true);
            }}
            className="w-full"
          >
            <button
              type="submit"
              disabled={processing}
              className="btn-interaktif w-full h-11 px-3 rounded-[10px] text-body font-medium text-danger hover:bg-danger-soft flex items-center gap-2 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-50"
            >
              <LogOut className="w-4 h-4" />
              {processing ? "Keluar..." : "Keluar"}
            </button>
          </form>
        </div>
      );
    }

    return (
      <div className="flex items-center gap-2 pl-2 border-l border-line">
        <Link
          href="/pesanan"
          className="btn-interaktif h-9 px-2.5 rounded-[10px] text-caption font-semibold text-fg hover:bg-surface-2 transition-colors flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <ShoppingBag className="w-3.5 h-3.5 text-muted" />
          <span>Pesanan</span>
        </Link>

        {isAdmin && (
          <div className="flex items-center gap-1">
            <Link
              href="/admin/pesanan"
              className="btn-interaktif h-9 px-2.5 rounded-[10px] text-caption font-semibold text-primary bg-primary-soft hover:bg-primary-soft/80 transition-colors flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <Shield className="w-3.5 h-3.5" />
              <span>Pesanan</span>
            </Link>
            <Link
              href="/admin/pengiriman"
              className="btn-interaktif h-9 px-2.5 rounded-[10px] text-caption font-semibold text-primary bg-primary-soft hover:bg-primary-soft/80 transition-colors flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              <span>Pengiriman</span>
            </Link>
          </div>
        )}

        <div className="flex items-center gap-1.5 text-caption font-semibold text-fg px-1">
          <User className="w-4 h-4 text-primary" />
          <span className="max-w-[100px] truncate">{user.name || user.email}</span>
        </div>

        <form
          action={signOutAction}
          onSubmit={() => setProcessing(true)}
          className="flex"
        >
          <button
            type="submit"
            disabled={processing}
            className="btn-interaktif h-9 px-2.5 rounded-[10px] text-caption font-medium text-muted hover:text-danger hover:bg-surface-2 transition-colors duration-150 flex items-center gap-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-50"
            title="Keluar dari akun"
          >
            <LogOut className="w-3.5 h-3.5" />
            {processing ? "Keluar..." : "Keluar"}
          </button>
        </form>
      </div>
    );
  }

  if (isMobile) {
    return (
      <div className="grid grid-cols-2 gap-2 pt-2 border-t border-line">
        <Link
          href="/masuk"
          onClick={onItemClick}
          className="btn-interaktif h-11 px-3 rounded-[10px] border border-line text-body font-medium text-fg hover:bg-surface-2 flex items-center justify-center transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          Masuk
        </Link>
        <Link
          href="/daftar"
          onClick={onItemClick}
          className="btn-interaktif h-11 px-3 rounded-[10px] bg-primary text-primary-fg text-body font-medium hover:bg-primary/90 flex items-center justify-center transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          Daftar
        </Link>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-1.5 pl-2 border-l border-line">
      <Link
        href="/masuk"
        className="btn-interaktif h-9 px-3 rounded-[10px] text-caption font-semibold text-fg hover:bg-surface-2 transition-colors duration-150 flex items-center gap-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        <LogIn className="w-3.5 h-3.5 text-muted" />
        Masuk
      </Link>
      <Link
        href="/daftar"
        className="btn-interaktif h-9 px-3 rounded-[10px] bg-primary text-primary-fg text-caption font-semibold hover:bg-primary/90 transition-colors duration-150 flex items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        Daftar
      </Link>
    </div>
  );
}
