import Link from "next/link";
import { getOrCreateCart } from "@/lib/cart";
import { CartView } from "@/components/cart/CartView";
import { ShoppingBag, ChevronRight } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function CartPage() {
  const cart = await getOrCreateCart();

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 space-y-6">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-1.5 text-caption text-text-muted">
        <Link href="/" className="hover:text-primary transition-colors">
          Beranda
        </Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="text-text-main font-medium">Keranjang Belanja</span>
      </nav>

      <div className="flex items-center gap-2">
        <ShoppingBag className="w-6 h-6 text-primary" />
        <h1 className="text-h1 text-text-main">Keranjang Belanja</h1>
      </div>

      <CartView items={cart.items} />
    </div>
  );
}
