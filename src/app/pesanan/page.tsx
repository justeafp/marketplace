import { redirect } from "next/navigation";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatRupiah } from "@/lib/format";
import { bereskanKedaluwarsa } from "@/lib/order";
import { getStatusBadge } from "./[id]/page";
import { Card } from "@/components/ui/Card";
import { ReorderButton } from "@/components/order/ReorderButton";
import { ShoppingBag, ChevronRight } from "lucide-react";

export default async function OrderListPage() {
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/masuk?callbackUrl=/pesanan");
  }

  // Panggil penyelesaian pesanan kedaluwarsa di awal halaman
  await bereskanKedaluwarsa();

  const orders = await prisma.order.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: "desc" },
    include: {
      items: true,
    },
  });

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 md:py-8 space-y-6">
      <div className="space-y-1">
        <h1 className="text-h1 text-fg">Pesanan Saya</h1>
        <p className="text-caption text-muted">
          Pantau status pesanan dan konfirmasi pembayaran produk segar Anda
        </p>
      </div>

      {orders.length === 0 ? (
        <Card className="p-10 text-center space-y-4">
          <div className="w-16 h-16 rounded-full bg-primary-soft flex items-center justify-center text-primary mx-auto">
            <ShoppingBag className="w-8 h-8" />
          </div>
          <div>
            <h2 className="text-h2 text-fg">Belum Ada Pesanan</h2>
            <p className="text-body text-muted mt-1">
              Anda belum pernah membuat pesanan di rensth. Temukan sayur dan buah segar langsung dari petani lokal.
            </p>
          </div>
          <div>
            <Link
              href="/produk"
              className="btn-interaktif inline-flex items-center justify-center h-11 px-5 rounded-[10px] bg-primary text-primary-fg text-body font-semibold hover:bg-primary/90 transition-colors"
            >
              Mulai Belanja
            </Link>
          </div>
        </Card>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <Card key={order.id} className="p-4 sm:p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
                <div className="space-y-0.5">
                  <span className="font-bold text-body text-fg block">
                    {order.orderNumber}
                  </span>
                  <span className="text-[11px] text-muted block">
                    {new Date(order.createdAt).toLocaleString("id-ID", {
                      timeZone: "Asia/Jakarta",
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}{" "}
                    WIB
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {getStatusBadge(order.status)}
                </div>
              </div>

              {/* Rincian Singkat Item */}
              <div className="text-caption text-fg space-y-1">
                <p className="font-medium text-body">
                  {order.items[0]?.productName}{" "}
                  {order.items.length > 1 && (
                    <span className="text-muted font-normal">
                      dan {order.items.length - 1} produk lainnya
                    </span>
                  )}
                </p>
                <p className="text-muted">
                  Jadwal Kirim: {order.deliverySlotTime}
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-line">
                <div>
                  <span className="text-[11px] text-muted block">Total Belanja:</span>
                  <span className="font-bold text-body text-fg tabular-nums">
                    {formatRupiah(order.total)}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <ReorderButton orderId={order.id} />
                  <Link
                    href={`/pesanan/${order.id}`}
                    className="btn-interaktif inline-flex items-center gap-1 h-9 px-3 rounded-[10px] bg-primary text-primary-fg text-caption font-semibold hover:bg-primary/90"
                  >
                    <span>Detail Pesanan</span>
                    <ChevronRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
