import Link from "next/link";
import { Carrot } from "lucide-react";

export function Footer() {
  return (
    <footer className="mt-16 bg-surface border-t border-line py-8">
      <div className="max-w-6xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4 text-center sm:text-left">
        <div className="flex flex-col sm:flex-row items-center gap-2">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-md bg-primary flex items-center justify-center">
              <Carrot className="w-4 h-4 text-primary-fg" />
            </div>
            <span className="font-heading font-bold text-fg text-body">
              rensth
            </span>
          </div>
          <span className="text-caption text-muted">
            Pasar pangan segar langsung dari petani lokal
          </span>
        </div>
        <div className="flex flex-col sm:flex-row items-center gap-4 text-caption text-muted">
          <div className="flex items-center gap-4">
            <Link href="/produk" className="hover:text-primary transition-colors duration-150">
              Katalog Produk
            </Link>
            <Link href="/paket" className="hover:text-primary transition-colors duration-150">
              Paket Hemat
            </Link>
          </div>
          <span className="text-caption text-muted border-t sm:border-t-0 sm:border-l border-line pt-2 sm:pt-0 sm:pl-4">
            &copy; 2026 rensth. All rights reserved.
          </span>
        </div>
      </div>
    </footer>
  );
}
