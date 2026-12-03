"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { reorderAction } from "@/app/actions/order";
import { notify } from "@/lib/notify";
import { RotateCcw } from "lucide-react";

export function ReorderButton({ orderId }: { orderId: string }) {
  const router = useRouter();
  const [loading, setLoading] = React.useState(false);

  const handleReorder = async () => {
    setLoading(true);
    try {
      const res = await reorderAction(orderId);
      if (res.success) {
        if (res.skippedItems && res.skippedItems.length > 0) {
          notify.peringatan(
            `${res.skippedItems.join(", ")} habis dan dilewati.`
          );
        }
        if (res.addedCount && res.addedCount > 0) {
          notify.sukses(`${res.addedCount} produk dimasukkan ke keranjang`, {
            action: {
              label: "Buka Keranjang",
              onClick: () => router.push("/keranjang"),
            },
          });
        }
        router.push("/keranjang");
      } else {
        notify.galat(res.message || "Gagal memproses pesanan ulang.");
      }
    } catch {
      notify.galat("Gagal memproses. Periksa koneksi lalu coba lagi.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      disabled={loading}
      onClick={handleReorder}
      className="btn-interaktif flex items-center gap-1.5"
    >
      <RotateCcw className="w-3.5 h-3.5" />
      {loading ? "Memproses..." : "Pesan Lagi"}
    </Button>
  );
}
