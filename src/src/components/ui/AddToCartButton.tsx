"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { addToCartAction } from "@/app/actions/cart";
import { ShoppingBag, Loader2 } from "lucide-react";
import { notify } from "@/lib/notify";
import { Button } from "@/components/ui/Button";

interface AddToCartButtonProps {
  variantId?: string;
  bundleId?: string;
  productName?: string;
  disabled?: boolean;
  stockCount?: number;
  className?: string;
  label?: string;
}

type Status = "idle" | "loading" | "done" | "error";

export function AddToCartButton({
  variantId,
  bundleId,
  productName,
  disabled,
  stockCount,
  className,
  label = "Beli Sekarang",
}: AddToCartButtonProps) {
  const router = useRouter();
  const [status, setStatus] = React.useState<Status>("idle");

  async function handleAdd() {
    if (disabled || status === "loading") return;
    setStatus("loading");
    try {
      const result = await addToCartAction({
        variantId,
        bundleId,
        quantity: 1,
      });

      if (result.success) {
        setStatus("done");
        if (result.adjusted) {
          notify.peringatan(result.message || "Jumlah melebihi stok, otomatis disesuaikan.", {
            action: {
              label: "Lihat",
              onClick: () => {
                router.push("/keranjang");
              },
            },
          });
        } else {
          notify.sukses(`${productName || "Item"} masuk keranjang`, {
            action: {
              label: "Lihat",
              onClick: () => {
                router.push("/keranjang");
              },
            },
          });
        }
      } else {
        setStatus("error");
        notify.galat(result.message || "Gagal menambahkan ke keranjang.");
      }
    } catch {
      setStatus("error");
      notify.galat("Gagal menyimpan. Periksa koneksi lalu coba lagi.");
    } finally {
      setTimeout(() => setStatus("idle"), 1500);
    }
  }

  if (disabled) {
    return (
      <Button
        type="button"
        disabled
        variant="primary"
        className={className || "w-full h-11"}
      >
        Stok habis
      </Button>
    );
  }

  // Teks jika stok menipis (N <= 5)
  const isLimited = stockCount !== undefined && stockCount > 0 && stockCount <= 5;

  return (
    <Button
      type="button"
      onClick={handleAdd}
      disabled={status === "loading"}
      variant="primary"
      className={className || "w-full h-11 text-caption font-semibold flex items-center justify-center gap-2"}
    >
      {status === "loading" ? (
        <>
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>Menambahkan...</span>
        </>
      ) : (
        <>
          <ShoppingBag className="w-4 h-4" />
          <span>
            {label}
            {isLimited && ` (Stok tinggal ${stockCount} paket)`}
          </span>
        </>
      )}
    </Button>
  );
}
