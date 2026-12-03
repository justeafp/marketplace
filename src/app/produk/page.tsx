import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getTodayWIB } from "@/lib/format";
import { productFilterSchema } from "@/lib/schemas";
import { ProductCard } from "@/components/catalog/ProductCard";
import { ProductFilters } from "@/components/catalog/ProductFilters";
import { SearchBar } from "@/components/catalog/SearchBar";
import { ArrowLeft, ArrowRight, PackageSearch } from "lucide-react";

interface ProductListingPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function ProductListingPage({
  searchParams,
}: ProductListingPageProps) {
  const rawParams = await searchParams;

  // Validasi Zod dengan fallback nilai default
  const parsed = productFilterSchema.safeParse({
    q: typeof rawParams.q === "string" ? rawParams.q : undefined,
    kategori:
      typeof rawParams.kategori === "string" ? rawParams.kategori : undefined,
    petani: typeof rawParams.petani === "string" ? rawParams.petani : undefined,
    minHarga:
      typeof rawParams.minHarga === "string" ? rawParams.minHarga : undefined,
    maxHarga:
      typeof rawParams.maxHarga === "string" ? rawParams.maxHarga : undefined,
    tersedia:
      typeof rawParams.tersedia === "string" ? rawParams.tersedia : undefined,
    urut: typeof rawParams.urut === "string" ? rawParams.urut : undefined,
    halaman:
      typeof rawParams.halaman === "string" ? rawParams.halaman : undefined,
  });

  const filter = parsed.success
    ? parsed.data
    : {
        q: "",
        kategori: "",
        petani: "",
        minHarga: undefined,
        maxHarga: undefined,
        tersedia: false,
        urut: "terbaru" as const,
        halaman: 1,
      };

  const pageSize = 12;
  const skip = (filter.halaman - 1) * pageSize;

  const { start: todayStart, end: todayEnd } = getTodayWIB();

  // Konstruksi Prisma Where Query
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const where: any = { active: true };

  if (filter.q) {
    where.name = {
      contains: filter.q,
    };
  }

  if (filter.kategori) {
    where.category = {
      slug: filter.kategori,
    };
  }

  if (filter.petani) {
    where.sellerId = filter.petani;
  }

  // Filter varian (harga & stok)
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const variantConditions: any = {};
  if (filter.tersedia) {
    variantConditions.stock = { gt: 0 };
  }
  if (filter.minHarga !== undefined || filter.maxHarga !== undefined) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const priceCond: any = {};
    if (filter.minHarga !== undefined) priceCond.gte = filter.minHarga;
    if (filter.maxHarga !== undefined) priceCond.lte = filter.maxHarga;
    variantConditions.price = priceCond;
  }

  if (Object.keys(variantConditions).length > 0) {
    where.variants = {
      some: variantConditions,
    };
  }

  // Urutan
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let orderBy: any = { createdAt: "desc" };
  if (filter.urut === "termurah") {
    // Sorting termurah berdasarkan created/promo
    orderBy = { createdAt: "desc" };
  } else if (filter.urut === "termahal") {
    orderBy = { createdAt: "asc" };
  }

  // Query Database
  const [totalCount, products, categories, sellers] = await Promise.all([
    prisma.product.count({ where }),
    prisma.product.findMany({
      where,
      skip,
      take: pageSize,
      include: {
        category: true,
        seller: true,
        variants: {
          orderBy: { isDefault: "desc" },
        },
      },
      orderBy,
    }),
    prisma.category.findMany({
      select: { id: true, name: true, slug: true },
      orderBy: { name: "asc" },
    }),
    prisma.sellerProfile.findMany({
      select: { id: true, farmName: true },
      orderBy: { farmName: "asc" },
    }),
  ]);

  // Urutkan harga di JS jika diminta termurah / termahal
  if (filter.urut === "termurah") {
    products.sort((a, b) => {
      const pA = a.variants[0]?.price ?? 0;
      const pB = b.variants[0]?.price ?? 0;
      return pA - pB;
    });
  } else if (filter.urut === "termahal") {
    products.sort((a, b) => {
      const pA = a.variants[0]?.price ?? 0;
      const pB = b.variants[0]?.price ?? 0;
      return pB - pA;
    });
  }

  const totalPages = Math.ceil(totalCount / pageSize);

  // Helper membuat pagination link
  const makePageLink = (p: number) => {
    const params = new URLSearchParams();
    if (filter.q) params.set("q", filter.q);
    if (filter.kategori) params.set("kategori", filter.kategori);
    if (filter.petani) params.set("petani", filter.petani);
    if (filter.minHarga) params.set("minHarga", String(filter.minHarga));
    if (filter.maxHarga) params.set("maxHarga", String(filter.maxHarga));
    if (filter.tersedia) params.set("tersedia", "true");
    if (filter.urut) params.set("urut", filter.urut);
    params.set("halaman", String(p));
    return `/produk?${params.toString()}`;
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 space-y-6">
      <div className="space-y-3">
        <SearchBar defaultValue={filter.q} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 items-start">
        {/* Kolom Filter */}
        <div className="md:col-span-1">
          <ProductFilters categories={categories} sellers={sellers} />
        </div>

        {/* Kolom Daftar Produk */}
        <div className="md:col-span-3 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-body text-text-muted">
              Menampilkan{" "}
              <strong className="text-text-main font-semibold">
                {products.length}
              </strong>{" "}
              dari {totalCount} produk
            </span>
          </div>

          {products.length === 0 ? (
            <div className="bg-surface rounded-xl border border-border-line p-8 text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-primary-light flex items-center justify-center text-primary mx-auto">
                <PackageSearch className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-h3 text-text-main">
                  Produk tidak ditemukan
                </h3>
                <p className="text-body text-text-muted mt-1">
                  Coba ubah kata kunci atau hapus filter untuk melihat produk
                  lainnya.
                </p>
              </div>
              <div className="pt-2">
                <Link
                  href="/produk"
                  className="inline-flex items-center justify-center h-10 px-4 rounded-lg bg-primary text-primary-fg text-body font-medium hover:bg-primary/90 transition-colors"
                >
                  Hapus Semua Filter
                </Link>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
              {products.map((product) => {
                const defaultVariant = product.variants[0];
                const isToday =
                  new Date(product.harvestedAt) >= todayStart &&
                  new Date(product.harvestedAt) <= todayEnd;
                return (
                  <ProductCard
                    key={product.id}
                    id={product.id}
                    name={product.name}
                    slug={product.slug}
                    categoryName={product.category.name}
                    sellerFarm={product.seller.farmName}
                    imageUrl={product.imageUrl}
                    isPromo={product.isPromo}
                    promoPercent={product.promoPercent}
                    isTodayHarvest={isToday}
                    defaultVariant={
                      defaultVariant
                        ? {
                            id: defaultVariant.id,
                            price: defaultVariant.price,
                            unit: defaultVariant.unit,
                            unitWeight: defaultVariant.unitWeight,
                            stock: defaultVariant.stock,
                          }
                        : undefined
                    }
                  />
                );
              })}
            </div>
          )}

          {/* Paginasi */}
          {totalPages > 1 && (
            <div className="pt-6 border-t border-border-line flex items-center justify-between">
              <div>
                {filter.halaman > 1 ? (
                  <Link
                    href={makePageLink(filter.halaman - 1)}
                    className="inline-flex items-center gap-1.5 h-10 px-4 rounded-lg bg-surface border border-border-line text-body font-medium text-text-main hover:bg-canvas transition-colors"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    Sebelumnya
                  </Link>
                ) : (
                  <span className="inline-flex items-center gap-1.5 h-10 px-4 rounded-lg bg-surface/50 border border-border-line text-body font-medium text-text-muted cursor-not-allowed">
                    <ArrowLeft className="w-4 h-4" />
                    Sebelumnya
                  </span>
                )}
              </div>

              <span className="text-body text-text-muted">
                Halaman {filter.halaman} dari {totalPages}
              </span>

              <div>
                {filter.halaman < totalPages ? (
                  <Link
                    href={makePageLink(filter.halaman + 1)}
                    className="inline-flex items-center gap-1.5 h-10 px-4 rounded-lg bg-surface border border-border-line text-body font-medium text-text-main hover:bg-canvas transition-colors"
                  >
                    Berikutnya
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                ) : (
                  <span className="inline-flex items-center gap-1.5 h-10 px-4 rounded-lg bg-surface/50 border border-border-line text-body font-medium text-text-muted cursor-not-allowed">
                    Berikutnya
                    <ArrowRight className="w-4 h-4" />
                  </span>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
