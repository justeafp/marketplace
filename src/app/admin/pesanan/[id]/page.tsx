import { notFound } from "next/navigation";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatRupiah, formatIsiPaket } from "@/lib/format";
import { buatLinkWa } from "@/lib/order";
import { getStatusBadge } from "@/app/pesanan/[id]/page";
import { AdminOrderActions } from "@/components/admin/AdminOrderActions";
import { CopyKoordinatButton } from "@/components/admin/CopyKoordinatButton";
import { Card } from "@/components/ui/Card";
import { ChevronRight, ExternalLink, Phone } from "lucide-react";

export default async function AdminOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await auth();

  if (!session?.user?.id || session.user.role !== "ADMIN") {
    notFound();
  }

  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      user: { select: { name: true, email: true } },
      items: true,
      statusHistory: {
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!order) {
    notFound();
  }

  const waPelangganLink = buatLinkWa(
    order.phoneNumber,
    `Halo ${order.recipientName}, kami dari admin rensth terkait pesanan ${order.orderNumber}.`
  );

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 md:py-8 space-y-6">
      {/* Breadcrumb & Header */}
      <div className="space-y-2">
        <nav className="flex items-center gap-1.5 text-caption text-muted">
          <Link href="/admin/pesanan" className="hover:text-primary transition-colors">
            Kelola Pesanan
          </Link>
          <ChevronRight className="w-3.5 h-3.5" />
          <span className="text-fg font-medium">{order.orderNumber}</span>
        </nav>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
          <div className="space-y-1">
            <h1 className="text-h1 text-fg">Kelola Pesanan {order.orderNumber}</h1>
            <p className="text-caption text-muted">
              Pelanggan: {order.recipientName} ({order.user.name || order.user.email})
            </p>
          </div>
          <div className="flex items-center gap-2 self-start sm:self-auto">
            {getStatusBadge(order.status)}
          </div>
        </div>
      </div>

      {/* Aksi Operasional Status Admin */}
      <Card className="p-4 sm:p-5 bg-surface border-line space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <span className="font-semibold text-body text-fg">
            Tindakan Operasional:
          </span>
          <AdminOrderActions
            orderId={order.id}
            orderNumber={order.orderNumber}
            currentStatus={order.status}
            total={order.total}
            recipientName={order.recipientName}
            phoneNumber={order.phoneNumber}
            paymentMarkedAt={order.paymentMarkedAt}
            deliveryDate={order.deliveryDate}
            deliverySlotTime={order.deliverySlotTime}
            batalOtomatis={order.batalOtomatis}
          />
        </div>
      </Card>

      {/* Rincian Pesanan & Alamat */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2 space-y-4">
          {/* Daftar Item */}
          <Card className="p-4 space-y-4">
            <h3 className="text-h3 text-fg border-b border-line pb-3">
              Item Pesanan ({order.items.length})
            </h3>
            <div className="divide-y divide-line">
              {order.items.map((it) => {
                let isiPaket: { nama?: string; satuan?: string; perPaket?: number }[] = [];
                if (it.bundleItemsSnapshot) {
                  try {
                    isiPaket = JSON.parse(it.bundleItemsSnapshot);
                  } catch {
                    isiPaket = [];
                  }
                }

                return (
                <div key={it.id} className="py-3 first:pt-0 last:pb-0 flex justify-between gap-3 text-body">
                  <div className="space-y-0.5">
                    <span className="font-semibold text-fg block">{it.productName}</span>
                    <span className="text-caption text-muted block">
                      {it.quantity} x {formatRupiah(it.price)} / {it.unitName}
                    </span>
                    {isiPaket.length > 0 && (
                      <span className="text-caption text-muted block">
                        Isi: {formatIsiPaket(isiPaket)}
                      </span>
                    )}
                    {it.notes && (
                      <span className="text-[11px] text-muted italic block">
                        Catatan: &ldquo;{it.notes}&rdquo;
                      </span>
                    )}
                  </div>
                  <span className="font-bold text-fg tabular-nums self-center">
                    {formatRupiah(it.price * it.quantity)}
                  </span>
                </div>
                );
              })}
            </div>
          </Card>

          {/* Riwayat Status */}
          <Card className="p-4 space-y-4">
            <h3 className="text-h3 text-fg border-b border-line pb-3">
              Garis Waktu Pesanan
            </h3>
            <div className="space-y-3">
              {order.statusHistory.map((hist, idx) => (
                <div key={hist.id} className="flex gap-3 text-caption">
                  <div className="flex flex-col items-center">
                    <div className="w-2.5 h-2.5 rounded-full bg-primary mt-1" />
                    {idx < order.statusHistory.length - 1 && (
                      <div className="w-0.5 flex-1 bg-line my-1" />
                    )}
                  </div>
                  <div className="space-y-0.5 pb-2">
                    <span className="font-semibold text-fg block">
                      {hist.status.replace("_", " ")}
                    </span>
                    {hist.notes && <p className="text-muted">{hist.notes}</p>}
                    <span className="text-[11px] text-muted block">
                      {new Date(hist.createdAt).toLocaleString("id-ID", {
                        timeZone: "Asia/Jakarta",
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}{" "}
                      WIB
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>

        {/* Kolom Kanan: Kontak Pelanggan & Alamat */}
        <div className="space-y-4">
          <Card className="p-4 space-y-3">
            <h3 className="text-h3 text-fg border-b border-line pb-2">
              Kontak Pelanggan
            </h3>
            <div className="text-caption text-fg space-y-2">
              <div>
                <span className="font-bold text-body block">{order.recipientName}</span>
                <span className="text-muted block">{order.phoneNumber}</span>
              </div>
              <a
                href={waPelangganLink}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-interaktif inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary-soft text-primary font-semibold text-caption hover:bg-primary-soft/80"
              >
                <Phone className="w-3.5 h-3.5" />
                <span>Hubungi via WhatsApp</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </Card>

          <Card className="p-4 space-y-3">
            <h3 className="text-h3 text-fg border-b border-line pb-2">
              Alamat Pengiriman
            </h3>
            <div className="text-caption text-fg space-y-1">
              <p>{order.streetAddress}</p>
              <p>{order.district}, {order.city} {order.postalCode}</p>
              {order.distanceKm !== null && order.distanceKm !== undefined && (
                <p className="text-muted">Jarak ± {order.distanceKm} km</p>
              )}
              {order.latitude !== null && order.longitude !== null && (
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${order.latitude},${order.longitude}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-primary text-caption hover:underline"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Buka di Google Maps
                  </a>
                  <CopyKoordinatButton lat={order.latitude} lng={order.longitude} />
                </div>
              )}
            </div>
          </Card>

          <Card className="p-4 space-y-3">
            <h3 className="text-h3 text-fg border-b border-line pb-2">
              Jadwal Pengiriman
            </h3>
            <p className="text-body font-semibold text-fg">{order.deliverySlotTime}</p>
          </Card>

          <Card className="p-4 space-y-3">
            <h3 className="text-h3 text-fg border-b border-line pb-2">
              Rincian Biaya
            </h3>
            <div className="space-y-2 text-caption">
              <div className="flex justify-between text-muted">
                <span>Subtotal</span>
                <span className="tabular-nums text-fg">{formatRupiah(order.subtotal)}</span>
              </div>
              {order.discountAmount > 0 && (
                <div className="flex justify-between text-promo-text">
                  <span>Diskon</span>
                  <span className="tabular-nums">- {formatRupiah(order.discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-muted">
                <span>Ongkir</span>
                <span className="tabular-nums text-fg">
                  {order.shippingFee === 0 ? "GRATIS" : formatRupiah(order.shippingFee)}
                </span>
              </div>
              <div className="pt-2 border-t border-line flex justify-between text-body font-bold text-fg">
                <span>Total</span>
                <span className="text-primary tabular-nums">{formatRupiah(order.total)}</span>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
