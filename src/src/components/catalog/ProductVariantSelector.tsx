"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { formatRupiah } from "@/lib/format";
import { Button } from "@/components/ui/Button";
import { ShoppingBag, Check } from "lucide-react";
import { addToCartAction } from "@/app/actions/cart";
import { notify } from "@/lib/notify";

interface Variant {
  id: string;
  unit: string;
  unitWeight: number;
  price: number;
  stock: number;
  isDefault: boolean;
}

interface ProductVariantSelectorProps {
  variants: Variant[];
  isPromo: boolean;
  promoPercent: number;
  productName?: string;
}

export function ProductVariantSelector({
  variants,
  isPromo,
  promoPercent,
  productName = "Produk",
}: ProductVariantSelectorProps) {
  const router = useRouter();
  const defaultVariant = variants.find((v) => v.isDefault) || variants[0];
  const [selectedVariant, setSelectedVariant] = React.useState<Variant>(defaultVariant);
  const [loading, setLoading] = React.useState(false);

  const price = selectedVariant?.price ?? 0;
  const finalPrice =
    isPromo && promoPercent > 0
      ? Math.round(price * (1 - promoPercent / 100))
      : price;

  const isOutOfStock = !selectedVariant || selectedVariant.stock <= 0;
  const lowStock = !isOutOfStock && selectedVariant && selectedVariant.stock <= 5;

  const handleAddToCart = async () => {
    if (!selectedVariant) return;
    setLoading(true);
    try {
      const res = await addToCartAction({
        variantId: selectedVariant.id,
        quantity: 1,
      });
      if (res.success) {
        if (res.adjusted) {
          notify.peringatan(
            `Stok ${productName} tinggal ${selectedVariant.stock}, jumlah disesuaikan.`
          );
        } else {
          notify.sukses(`${productName} (${selectedVariant.unit}) masuk keranjang`, {
            action: {
              label: "Lihat",
              onClick: () => {
                router.push("/keranjang");
              },
            },
          });
        }
      } else {
        notify.galat(res.message || "Gagal menambahkan produk.");
      }
    } catch {
      notify.galat("Gagal menyimpan. Periksa koneksi lalu coba lagi.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* Pilihan Satuan */}
      <div>
        <label className="block text-caption font-semibold text-muted mb-2">
          Pilih Satuan Kemasan:
        </label>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {variants.map((variant) => {
            const isSelected = selectedVariant.id === variant.id;
            const variantOutOfStock = variant.stock <= 0;
            return (
              <button
                key={variant.id}
                type="button"
                onClick={() => setSelectedVariant(variant)}
                className={`btn-interaktif p-3 rounded-[10px] border text-left transition-all relative ${
                  isSelected
                    ? "border-primary bg-primary-soft ring-1 ring-primary"
                    : "border-line bg-surface hover:bg-surface-2"
                } ${variantOutOfStock ? "opacity-60" : ""}`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-body font-semibold text-fg capitalize">
                    {variant.unitWeight >= 1000
                      ? `${variant.unitWeight / 1000} kg`
                      : `${variant.unitWeight} gr`}{" "}
                    ({variant.unit})
                  </span>
                  {isSelected && <Check className="w-4 h-4 text-primary" />}
                </div>
                <div className="mt-1 text-caption font-medium text-primary tabular-nums">
                  {formatRupiah(variant.price)}
                </div>
                {variantOutOfStock && (
                  <span className="text-[11px] text-danger block mt-0.5">
                    Stok habis
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Harga & Informasi Stok */}
      <div className="p-3.5 bg-bg rounded-xl border border-line space-y-1">
        <div className="text-caption text-muted">Total Harga:</div>
        <div className="flex items-baseline gap-2">
          <span className="text-h1 font-bold text-fg tabular-nums">
            {formatRupiah(finalPrice)}
          </span>
          {isPromo && promoPercent > 0 && (
            <span className="text-body text-muted line-through tabular-nums">
              {formatRupiah(price)}
            </span>
          )}
          <span className="text-caption text-muted">
            /{selectedVariant.unit}
          </span>
        </div>
        <div className="text-caption text-muted pt-1">
          {isOutOfStock ? (
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-caption font-medium bg-surface-2 text-muted">
              Stok habis
            </span>
          ) : lowStock ? (
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-caption font-medium bg-warning-soft text-warning">
              Tinggal {selectedVariant.stock} satuan
            </span>
          ) : (
            <span>
              Tersisa <strong className="text-fg tabular-nums">{selectedVariant.stock}</strong> satuan
            </span>
          )}
        </div>
      </div>

      {/* Tombol Aksi */}
      <div>
        {isOutOfStock ? (
          <Button
            type="button"
            disabled
            className="w-full h-12 text-body font-semibold cursor-not-allowed bg-surface-2 text-muted"
          >
            Stok Habis
          </Button>
        ) : (
          <Button
            type="button"
            variant="primary"
            disabled={loading}
            onClick={handleAddToCart}
            className="btn-interaktif w-full h-12 text-body font-semibold flex items-center justify-center gap-2"
          >
            <ShoppingBag className="w-5 h-5" />
            {loading ? "Menambahkan..." : "Tambah ke Keranjang"}
          </Button>
        )}
      </div>
    </div>
  );
}
