import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { formatWIBDate, getTodayWIB } from "@/lib/format";
import { ProductVariantSelector } from "@/components/catalog/ProductVariantSelector";
import { Badge } from "@/components/ui/Badge";
import {
  Sparkles,
  MapPin,
  Calendar,
  Box,
  Star,
  ChevronRight,
  ShieldCheck,
} from "lucide-react";

interface ProductDetailPageProps {
  params: Promise<{ slug: string }>;
}

export default async function ProductDetailPage({
  params,
}: ProductDetailPageProps) {
  const { slug } = await params;

  const product = await prisma.product.findUnique({
    where: { slug },
    include: {
      category: true,
      seller: {
        include: { user: true },
      },
      variants: {
        orderBy: { isDefault: "desc" },
      },
      reviews: {
        include: { user: true },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!product || !product.active) {
    notFound();
  }

  const { start: todayStart, end: todayEnd } = getTodayWIB();
  const isTodayHarvest =
    new Date(product.harvestedAt) >= todayStart &&
    new Date(product.harvestedAt) <= todayEnd;

  // Rata-rata rating
  const avgRating =
    product.reviews.length > 0
      ? (
          product.reviews.reduce((acc, r) => acc + r.rating, 0) /
          product.reviews.length
        ).toFixed(1)
      : null;

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 space-y-6">
      {/* Breadcrumb sederhana */}
      <nav className="flex items-center gap-1.5 text-caption text-text-muted overflow-x-auto whitespace-nowrap py-1">
        <Link href="/" className="hover:text-primary transition-colors">
          Beranda
        </Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <Link
          href={`/produk?kategori=${product.category.slug}`}
          className="hover:text-primary transition-colors"
        >
          {product.category.name}
        </Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="text-text-main font-medium truncate max-w-[200px]">
          {product.name}
        </span>
      </nav>

      {/* Main Product Layout */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-10 items-start">
        {/* Gambar Produk */}
        <div className="relative aspect-square w-full rounded-2xl overflow-hidden bg-surface-2 border border-border-line">
          <Image
            src={product.imageUrl}
            alt={product.name}
            fill
            sizes="(max-width: 768px) 100vw, 50vw"
            className="object-cover"
            priority
          />
          <div className="absolute top-3 left-3 flex flex-col gap-1.5">
            {product.isPromo && product.promoPercent > 0 && (
              <Badge variant="promo">
                Diskon {product.promoPercent}%
              </Badge>
            )}
            {isTodayHarvest && (
              <Badge variant="primary" className="flex items-center gap-1">
                <Sparkles className="w-3 h-3" />
                Panen Hari Ini
              </Badge>
            )}
          </div>
        </div>

        {/* Informasi dan Aksi */}
        <div className="space-y-6">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="text-caption font-semibold text-primary uppercase tracking-wider">
                {product.category.name}
              </span>
              {avgRating && (
                <span className="flex items-center gap-1 text-caption font-semibold text-text-main bg-canvas px-2 py-0.5 rounded border border-border-line">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                  {avgRating} ({product.reviews.length} ulasan)
                </span>
              )}
            </div>
            <h1 className="text-h1 text-text-main">{product.name}</h1>
            <p className="text-body text-text-muted mt-2">
              {product.description}
            </p>
          </div>

          {/* Varian Selector & Aksi Keranjang */}
          <ProductVariantSelector
            variants={product.variants}
            isPromo={product.isPromo}
            promoPercent={product.promoPercent}
          />

          {/* Informasi Petani & Panen */}
          <div className="p-4 bg-surface rounded-xl border border-border-line space-y-3">
            <span className="text-caption font-bold text-text-main uppercase tracking-wider block">
              Asal & Penanganan Pangan
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-caption">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                <div>
                  <span className="text-text-muted block">Petani / Kebun</span>
                  <span className="font-semibold text-text-main flex items-center gap-1">
                    {product.seller.farmName}
                    {product.seller.verified && (
                      <ShieldCheck className="w-3.5 h-3.5 text-primary" />
                    )}
                  </span>
                  <span className="text-text-muted block">
                    {product.seller.location}
                  </span>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Calendar className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                <div>
                  <span className="text-text-muted block">Tanggal Panen</span>
                  <span className="font-semibold text-text-main block">
                    {formatWIBDate(product.harvestedAt)}
                  </span>
                  {isTodayHarvest && (
                    <span className="text-primary font-medium text-[11px]">
                      Dipetik langsung pagi ini
                    </span>
                  )}
                </div>
              </div>

              <div className="sm:col-span-2 flex items-start gap-2.5 pt-2 border-t border-border-line">
                <Box className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                <div>
                  <span className="text-text-muted block">Cara Penyimpanan</span>
                  <span className="text-text-main font-medium block">
                    {product.storageInfo}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bagian Ulasan Pelanggan */}
      <section className="pt-6 border-t border-border-line space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-h2 text-text-main flex items-center gap-2">
            <Star className="w-5 h-5 text-amber-500 fill-amber-500" />
            Ulasan Pembeli ({product.reviews.length})
          </h2>
        </div>

        {product.reviews.length === 0 ? (
          <div className="p-6 bg-surface rounded-xl border border-border-line text-center">
            <p className="text-body text-text-muted">
              Belum ada ulasan untuk produk ini.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {product.reviews.map((rev) => (
              <div
                key={rev.id}
                className="p-4 bg-surface rounded-xl border border-border-line space-y-2"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-body text-text-main">
                      {rev.user.name || "Pembeli Terverifikasi"}
                    </span>
                    <span className="text-caption text-text-muted">
                      {formatWIBDate(rev.createdAt)}
                    </span>
                  </div>
                  <div className="flex items-center gap-0.5">
                    {Array.from({ length: rev.rating }).map((_, i) => (
                      <Star
                        key={i}
                        className="w-4 h-4 fill-amber-400 text-amber-400"
                      />
                    ))}
                  </div>
                </div>
                <p className="text-body text-text-main">{rev.comment}</p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
