import { redirect } from "next/navigation";
import Link from "next/link";
import { cookies } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getOrCreateCart } from "@/lib/cart";
import { ambilPengaturan } from "@/lib/pengaturan";
import { ambilKetersediaanKalender } from "@/lib/kalender";
import { formatIsiPaket } from "@/lib/format";
import { CheckoutView } from "@/components/checkout/CheckoutView";
import { ChevronRight, ShieldCheck } from "lucide-react";

export default async function CheckoutPage() {
  const session = await auth();

  // 1. Wajib login untuk checkout
  if (!session?.user?.id) {
    redirect("/masuk?callbackUrl=/checkout");
  }

  const userId = session.user.id;
  const cart = await getOrCreateCart();

  if (cart.items.length === 0) {
    redirect("/keranjang");
  }

  // 2. Ambil data alamat user & pengaturan toko
  const [addresses, settings, kalenderData] = await Promise.all([
    prisma.address.findMany({
      where: { userId },
      orderBy: { isDefault: "desc" },
    }),
    ambilPengaturan(),
    ambilKetersediaanKalender(),
  ]);

  const cookieStore = await cookies();
  const defaultSlotId = cookieStore.get("rensth_delivery_slot")?.value || "pagi";
  const defaultDateStr = kalenderData.days.find((d) => d.isAvailable)?.dateStr ||
    kalenderData.days[0]?.dateStr || "";

  // 3. Format item keranjang
  const cartItemsSummary = cart.items.map((it) => {
    let name = "Produk";
    let unitLabel = "satuan";
    let price = 0;
    let isi = "";

    if (it.variant) {
      name = it.variant.product.name;
      unitLabel = `${it.variant.unitWeight >= 1000 ? `${it.variant.unitWeight / 1000} kg` : `${it.variant.unitWeight} gr`} (${it.variant.unit})`;
      const base = it.variant.price;
      const promo = it.variant.product.isPromo ? it.variant.product.promoPercent : 0;
      price = promo > 0 ? Math.round(base * (1 - promo / 100)) : base;
    } else if (it.bundle) {
      name = it.bundle.name;
      unitLabel = "Paket Hemat";
      price = it.bundle.price;
      isi = formatIsiPaket(
        it.bundle.items.map((isiItem) => ({
          nama: isiItem.product?.name,
          satuan: isiItem.unitLabel,
          quantity: isiItem.quantity,
        }))
      );
    }

    return {
      id: it.id,
      name,
      unitLabel,
      price,
      quantity: it.quantity,
      isi,
    };
  });

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 space-y-6">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-1.5 text-caption text-muted">
        <Link href="/" className="hover:text-primary transition-colors">
          Beranda
        </Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <Link href="/keranjang" className="hover:text-primary transition-colors">
          Keranjang
        </Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="text-fg font-medium">Checkout Pesanan</span>
      </nav>

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-h1 text-fg flex items-center gap-2">
            <ShieldCheck className="w-6 h-6 text-primary" />
            Checkout Pesanan
          </h1>
          <p className="text-body text-muted mt-0.5">
            Periksa alamat, jadwal kirim, dan rincian belanjaan segar Anda
          </p>
        </div>
      </div>

      <CheckoutView
        addresses={addresses}
        cartItems={cartItemsSummary}
        calendarDays={kalenderData.days}
        defaultDateStr={defaultDateStr}
        defaultSlotId={defaultSlotId}
        storeInfo={{
          minSpend: settings.minSpend,
          freeShippingMin: settings.freeShippingMin,
          tokoSiap: settings.tokoLat !== null && settings.tokoLng !== null,
          isAdmin: session.user.role === "ADMIN",
        }}
      />
    </div>
  );
}
