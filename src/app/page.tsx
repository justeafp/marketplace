import Link from "next/link";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { getTodayWIB } from "@/lib/format";
import { SearchBar } from "@/components/catalog/SearchBar";
import { DeliverySlotPicker } from "@/components/catalog/DeliverySlotPicker";
import { ProductCard } from "@/components/catalog/ProductCard";
import { BundleCard } from "@/components/catalog/BundleCard";
import { ArrowRight } from "lucide-react";

export default async function HomePage() {
  const cookieStore = await cookies();
  const deliverySlot = cookieStore.get("rensth_delivery_slot")?.value || "pagi";

  const { start: todayStart, end: todayEnd } = getTodayWIB();

  // 1. Kategori dengan jumlah produk
  const categories = await prisma.category.findMany({
    orderBy: { name: "asc" },
    include: { _count: { select: { products: true } } },
  });

  // 2. Panen Hari Ini
  const todayHarvestProducts = await prisma.product.findMany({
    where: { active: true, harvestedAt: { gte: todayStart, lte: todayEnd } },
    take: 8,
    include: {
      seller: true,
      variants: { where: { isDefault: true }, take: 1 },
    },
    orderBy: { harvestedAt: "desc" },
  });

  // 3. Produk Promo
  const promoProducts = await prisma.product.findMany({
    where: { active: true, isPromo: true },
    take: 4,
    include: {
      seller: true,
      variants: { where: { isDefault: true }, take: 1 },
    },
    orderBy: { promoPercent: "desc" },
  });

  // 4. Paket Hemat
  const bundles = await prisma.bundle.findMany({
    where: { isAvailable: true },
    take: 3,
    include: { items: true },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="space-y-8">
      {/* 1. Pencarian & Jadwal Kirim — hanya desktop (mobile ada di Navbar) */}
      <div className="max-w-6xl mx-auto px-4 pt-6 space-y-3">
        <section className="hidden md:block space-y-3">
          <SearchBar />
          <DeliverySlotPicker initialSlot={deliverySlot} />
        </section>
        <section className="md:hidden">
          <DeliverySlotPicker initialSlot={deliverySlot} />
        </section>

        {/* 2. Kategori */}
        <section className="pt-2">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-h2 text-fg">Kategori Pangan</h2>
            <Link
              href="/produk"
              className="text-caption font-semibold text-primary hover:underline flex items-center gap-1"
            >
              Lihat semua
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {categories.map((cat) => (
              <Link
                key={cat.id}
                href={`/produk?kategori=${cat.slug}`}
                className="btn-interaktif p-3 bg-surface rounded-xl border border-line hover:border-primary hover:bg-primary-soft focus-visible:border-primary focus-visible:bg-primary-soft transition-colors duration-150 flex flex-col justify-between min-h-[72px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <span className="text-body font-semibold text-fg">{cat.name}</span>
                <span className="text-caption text-muted mt-1">
                  {cat._count.products} produk
                </span>
              </Link>
            ))}
          </div>
        </section>
      </div>

      {/* 3. Panen Hari Ini — Full-width band berlatar bg-primary-soft */}
      <section className="w-full bg-primary-soft py-8 border-y border-line">
        <div className="max-w-6xl mx-auto px-4">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-h2 text-fg">Panen Hari Ini</h2>
              <p className="text-caption text-muted">
                Dipetik segar hari ini dari kebun petani mitra
              </p>
            </div>
            <Link
              href="/produk"
              className="text-caption font-semibold text-primary hover:underline flex items-center gap-1 shrink-0"
            >
              Semua Produk
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {todayHarvestProducts.length === 0 ? (
            <div className="p-8 text-center bg-surface rounded-xl border border-line">
              <p className="text-body text-muted">
                Belum ada jadwal panen terbit untuk hari ini.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-4">
              {todayHarvestProducts.map((product, idx) => {
                const v = product.variants[0];
                return (
                  <ProductCard
                    key={product.id}
                    id={product.id}
                    name={product.name}
                    slug={product.slug}
                    sellerFarm={product.seller.farmName}
                    imageUrl={product.imageUrl}
                    isPromo={product.isPromo}
                    promoPercent={product.promoPercent}
                    isTodayHarvest={true}
                    index={idx}
                    defaultVariant={
                      v
                        ? { id: v.id, price: v.price, unit: v.unit, unitWeight: v.unitWeight, stock: v.stock }
                        : undefined
                    }
                  />
                );
              })}
            </div>
          )}
        </div>
      </section>

      <div className="max-w-6xl mx-auto px-4 pb-6 space-y-8">
        {/* 4. Promo Pilihan */}
        {promoProducts.length > 0 && (
          <section>
            <div className="flex items-center justify-between mb-3">
              <div>
                <h2 className="text-h2 text-fg">Harga Promo Petani</h2>
                <p className="text-caption text-muted">
                  Potongan harga langsung dari pasokan panen melimpah
                </p>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
              {promoProducts.map((product, idx) => {
                const v = product.variants[0];
                const isToday =
                  new Date(product.harvestedAt) >= todayStart &&
                  new Date(product.harvestedAt) <= todayEnd;
                return (
                  <ProductCard
                    key={product.id}
                    id={product.id}
                    name={product.name}
                    slug={product.slug}
                    sellerFarm={product.seller.farmName}
                    imageUrl={product.imageUrl}
                    isPromo={product.isPromo}
                    promoPercent={product.promoPercent}
                    isTodayHarvest={isToday}
                    index={idx}
                    defaultVariant={
                      v
                        ? { id: v.id, price: v.price, unit: v.unit, unitWeight: v.unitWeight, stock: v.stock }
                        : undefined
                    }
                  />
                );
              })}
            </div>
          </section>
        )}

        {/* 5. Paket Hemat */}
        {bundles.length > 0 && (
          <section>
            <div className="flex items-center justify-between mb-3">
              <div>
                <h2 className="text-h2 text-fg">Paket Hemat Masak</h2>
                <p className="text-caption text-muted">
                  Bahan masak lengkap satu resep dengan harga lebih hemat
                </p>
              </div>
              <Link
                href="/paket"
                className="text-caption font-semibold text-primary hover:underline flex items-center gap-1 shrink-0"
              >
                Lihat semua
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
              {bundles.map((bundle) => (
                <BundleCard
                  key={bundle.id}
                  id={bundle.id}
                  name={bundle.name}
                  slug={bundle.slug}
                  description={bundle.description}
                  price={bundle.price}
                  originalPrice={bundle.originalPrice}
                  imageUrl={bundle.imageUrl}
                  itemCount={bundle.items.length}
                />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
