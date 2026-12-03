import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { formatRupiah } from "@/lib/format";
import { Badge } from "@/components/ui/Badge";
import { AddToCartButton } from "@/components/ui/AddToCartButton";
import { hitungKetersediaanPaketBySlug } from "@/lib/bundle";
import { ChevronRight, ArrowRight } from "lucide-react";

interface BundleDetailPageProps {
  params: Promise<{ slug: string }>;
}

export default async function BundleDetailPage({
  params,
}: BundleDetailPageProps) {
  const { slug } = await params;

  const bundle = await prisma.bundle.findUnique({
    where: { slug },
    include: {
      items: {
        include: {
          product: {
            include: {
              category: true,
              variants: {
                where: { isDefault: true },
                take: 1,
              },
            },
          },
        },
      },
    },
  });

  if (!bundle) {
    notFound();
  }

  // Hitung ketersediaan paket berdasarkan stok varian di server
  const avail = await hitungKetersediaanPaketBySlug(slug);
  const isAvailable = Boolean(avail && avail.isAvailable && avail.stock > 0);
  const stockCount = avail?.stock || 0;

  const hemat = bundle.originalPrice - bundle.price;
  const hematPercent = Math.round((hemat / bundle.originalPrice) * 100);

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 space-y-6">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-1.5 text-caption text-muted overflow-x-auto whitespace-nowrap py-1">
        <Link href="/" className="hover:text-primary transition-colors">
          Beranda
        </Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <Link href="/paket" className="hover:text-primary transition-colors">
          Paket Hemat
        </Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="text-fg font-medium truncate max-w-[200px]">
          {bundle.name}
        </span>
      </nav>

      {/* Main Bundle View */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-10 items-start">
        {/* Gambar Paket */}
        <div className="relative aspect-[4/3] w-full rounded-2xl overflow-hidden bg-surface-2 border border-line">
          <Image
            src={bundle.imageUrl}
            alt={bundle.name}
            fill
            sizes="(max-width: 768px) 100vw, 50vw"
            className="object-cover"
            priority
          />
          <div className="absolute top-3 left-3">
            <Badge variant="promo">
              Hemat {formatRupiah(hemat)} ({hematPercent}%)
            </Badge>
          </div>
        </div>

        {/* Informasi Harga & Aksi */}
        <div className="space-y-6">
          <div>
            <span className="text-caption font-semibold text-primary uppercase tracking-wider block mb-1">
              Paket Hemat Masak
            </span>
            <h1 className="text-h1 text-fg">{bundle.name}</h1>
            <p className="text-body text-muted mt-2">
              {bundle.description}
            </p>
          </div>

          {/* Kotak Perhitungan Harga Hemat */}
          <div className="p-4 bg-surface rounded-xl border border-line space-y-3">
            <div className="flex items-baseline justify-between border-b border-line pb-3">
              <div>
                <span className="text-caption text-muted block">
                  Harga Beli Satuan:
                </span>
                <span className="text-body text-muted line-through font-medium">
                  {formatRupiah(bundle.originalPrice)}
                </span>
              </div>
              <div className="text-right">
                <span className="text-caption font-semibold text-promo-text block">
                  Hemat Dibanding Satuan:
                </span>
                <span className="text-body font-bold text-promo-text">
                  - {formatRupiah(hemat)} ({hematPercent}%)
                </span>
              </div>
            </div>

            <div className="flex items-baseline justify-between pt-1">
              <span className="text-body font-semibold text-fg">
                Harga Paket Komplit:
              </span>
              <span className="text-h1 text-primary">
                {formatRupiah(bundle.price)}
              </span>
            </div>

            {/* Tombol AddToCartButton Terhubung Aksi */}
            <AddToCartButton
              bundleId={bundle.id}
              productName={bundle.name}
              disabled={!isAvailable}
              stockCount={stockCount}
              label="Beli Paket Hemat"
              className="w-full h-12 text-body font-semibold flex items-center justify-center gap-2 mt-2"
            />
          </div>
        </div>
      </div>

      {/* Rincian Produk di dalam Paket */}
      <section className="pt-6 border-t border-line space-y-4">
        <div>
          <h2 className="text-h2 text-fg">
            Isi Komponen Paket ({bundle.items.length} Produk)
          </h2>
          <p className="text-caption text-muted mt-0.5">
            Semua bahan di bawah ini sudah termasuk dalam satu harga paket:
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {bundle.items.map((item) => {
            const product = item.product;
            const defaultVariant = product.variants[0];
            const satuanPrice = defaultVariant
              ? defaultVariant.price * item.quantity
              : 0;

            return (
              <div
                key={item.id}
                className="p-3 bg-surface rounded-xl border border-line flex items-center gap-3"
              >
                <div className="relative w-16 h-16 rounded-lg bg-surface-2 overflow-hidden shrink-0">
                  <Image
                    src={product.imageUrl}
                    alt={product.name}
                    fill
                    className="object-cover"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <span className="text-caption text-muted block truncate">
                    {product.category.name}
                  </span>
                  <Link
                    href={`/produk/${product.slug}`}
                    className="text-body font-semibold text-fg hover:text-primary transition-colors block truncate"
                  >
                    {item.unitLabel}
                  </Link>
                  <div className="flex items-center justify-between text-caption mt-1">
                    <span className="text-muted">
                      Harga satuan: {formatRupiah(satuanPrice)}
                    </span>
                    <Link
                      href={`/produk/${product.slug}`}
                      className="text-primary font-medium hover:underline flex items-center gap-0.5"
                    >
                      Detail
                      <ArrowRight className="w-3 h-3" />
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
