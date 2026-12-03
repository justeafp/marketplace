import Link from "next/link";
import { formatRupiah } from "@/lib/format";
import { Badge } from "@/components/ui/Badge";
import { Card } from "@/components/ui/Card";
import { ProductImage } from "@/components/ui/ProductImage";
import { AddToCartButton } from "@/components/ui/AddToCartButton";

export interface ProductCardProps {
  id: string;
  name: string;
  slug: string;
  /** Nama kategori — diterima untuk kompatibilitas, tidak ditampilkan di kartu */
  categoryName?: string;
  sellerFarm: string;
  imageUrl?: string | null;
  isPromo: boolean;
  promoPercent: number;
  /** Index untuk staggered entrance animation */
  index?: number;
  /** Tidak dipakai di kartu; judul seksi sudah menjelaskan panen hari ini */
  isTodayHarvest?: boolean;
  defaultVariant?: {
    id: string;
    price: number;
    unit: string;
    unitWeight: number;
    stock: number;
  };
}

export function ProductCard({
  name,
  slug,
  sellerFarm,
  imageUrl,
  isPromo,
  promoPercent,
  index = 0,
  defaultVariant,
}: ProductCardProps) {
  const price = defaultVariant?.price ?? 0;
  const isOutOfStock = !defaultVariant || defaultVariant.stock <= 0;
  const lowStock = !isOutOfStock && defaultVariant && defaultVariant.stock <= 5;
  const finalPrice =
    isPromo && promoPercent > 0
      ? Math.round(price * (1 - promoPercent / 100))
      : price;

  const animationDelay = `${Math.min(index, 8) * 30}ms`;

  return (
    <div className="anim-masuk" style={{ animationDelay }}>
      <Card className="flex flex-col h-full group">
        {/* Gambar 1:1 */}
        <Link href={`/produk/${slug}`} className="relative block bg-surface-2">
          <ProductImage src={imageUrl} alt={name} outOfStock={isOutOfStock} />

          {/* Lencana diskon — hanya jika ada promo */}
          {isPromo && promoPercent > 0 && (
            <div className="absolute top-2 left-2">
              <Badge variant="promo">Diskon {promoPercent}%</Badge>
            </div>
          )}
        </Link>

        {/* Konten kartu */}
        <div className="p-3 flex flex-col flex-1 gap-2">
          {/* Nama produk */}
          <Link
            href={`/produk/${slug}`}
            className="text-body font-semibold text-fg line-clamp-2 hover:text-primary transition-colors duration-150 leading-snug"
          >
            {name}
          </Link>

          {/* Satuan */}
          {defaultVariant && (
            <p className="text-caption text-muted -mt-1">
              per {defaultVariant.unit}
            </p>
          )}

          <div className="mt-auto space-y-1.5">
            {/* Harga */}
            <div className="flex items-baseline gap-1.5 flex-wrap">
              <span className="text-body font-bold text-fg tabular-nums">
                {formatRupiah(finalPrice)}
              </span>
              {isPromo && promoPercent > 0 && (
                <span className="text-caption text-muted line-through tabular-nums">
                  {formatRupiah(price)}
                </span>
              )}
            </div>

            {/* Stok status chip */}
            {lowStock && (
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-caption font-medium bg-warning-soft text-warning">
                Tinggal {defaultVariant!.stock}
              </span>
            )}
            {isOutOfStock && (
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-caption font-medium bg-surface-2 text-muted">
                Stok habis
              </span>
            )}

            {/* Asal petani */}
            <p className="text-caption text-muted truncate">{sellerFarm}</p>

            {/* Tombol tambah */}
            {isOutOfStock ? (
              <AddToCartButton variantId="" productName={name} disabled />
            ) : defaultVariant ? (
              <AddToCartButton variantId={defaultVariant.id} productName={name} />
            ) : null}
          </div>
        </div>
      </Card>
    </div>
  );
}
