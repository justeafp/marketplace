import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import fs from "fs";
import path from "path";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatRupiah } from "@/lib/format";
import { buatLinkWa, buatLinkWaBatalOtomatis, OrderStatus } from "@/lib/order";
import { OrderDetailClient } from "@/components/order/OrderDetailClient";
import { ReorderButton } from "@/components/order/ReorderButton";
import { ChevronRight } from "lucide-react";

export function getStatusBadge(status: string) {
  switch (status) {
    case OrderStatus.MENUNGGU_PEMBAYARAN:
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-caption font-semibold bg-warning-soft text-warning">
          Menunggu Pembayaran
        </span>
      );
    case OrderStatus.DIPROSES:
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-caption font-semibold bg-primary-soft text-primary">
          Diproses
        </span>
      );
    case OrderStatus.DIKEMAS:
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-caption font-semibold bg-primary-soft text-primary">
          Dikemas
        </span>
      );
    case OrderStatus.DIKIRIM:
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-caption font-semibold bg-primary-soft text-primary">
          Dikirim
        </span>
      );
    case OrderStatus.SELESAI:
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-caption font-semibold bg-primary text-primary-fg">
          Selesai
        </span>
      );
    case OrderStatus.DIBATALKAN:
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-caption font-semibold bg-danger-soft text-danger">
          Dibatalkan
        </span>
      );
    default:
      return (
        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-caption font-semibold bg-surface-2 text-muted">
          {status}
        </span>
      );
  }
}

export default async function OrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await auth();

  if (!session?.user?.id) {
    redirect(`/masuk?callbackUrl=/pesanan/${id}`);
  }

  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      items: true,
      statusHistory: {
        orderBy: { createdAt: "desc" },
      },
    },
  });

  // Hanya pemilik pesanan atau ADMIN yang dapat melihat pesanan ini
  if (!order || (order.userId !== session.user.id && session.user.role !== "ADMIN")) {
    notFound();
  }

  // Cek ketersediaan file gambar QRIS
  const qrisPath = path.join(process.cwd(), "public", "qris.png");
  const hasQrisImage = fs.existsSync(qrisPath);

  const waAdmin = process.env.WA_ADMIN || "6285746901737";
  const namaQris = process.env.NAMA_QRIS || "rensth store";

  const waMessage = `Halo, saya sudah membayar pesanan ${order.orderNumber} sebesar ${formatRupiah(order.total)}. Berikut bukti transfernya.`;
  const waLink = buatLinkWa(waAdmin, waMessage);
  const waAdminBatalLink = buatLinkWaBatalOtomatis(waAdmin, order.orderNumber);

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 md:py-8 space-y-6">
      {/* Breadcrumb & Header Ringkas */}
      <div className="space-y-2">
        <nav className="flex items-center gap-1.5 text-caption text-muted">
          <Link href="/pesanan" className="hover:text-primary transition-colors">
            Pesanan Saya
          </Link>
          <ChevronRight className="w-3.5 h-3.5" />
          <span className="text-fg font-medium">{order.orderNumber}</span>
        </nav>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
          <div className="space-y-1">
            <h1 className="text-h1 text-fg">Pesanan {order.orderNumber}</h1>
            <p className="text-caption text-muted">
              Dibuat pada{" "}
              {new Date(order.createdAt).toLocaleString("id-ID", {
                timeZone: "Asia/Jakarta",
                dateStyle: "long",
                timeStyle: "short",
              })}{" "}
              WIB
            </p>
          </div>
          <div className="flex items-center gap-2 self-start sm:self-auto">
            {getStatusBadge(order.status)}
            <ReorderButton orderId={order.id} />
          </div>
        </div>
      </div>

      {/* Komponen Klien untuk Pembayaran QRIS & Rincian */}
      <OrderDetailClient
        order={{
          id: order.id,
          orderNumber: order.orderNumber,
          status: order.status,
          batalOtomatis: order.batalOtomatis,
          total: order.total,
          subtotal: order.subtotal,
          discountAmount: order.discountAmount,
          shippingFee: order.shippingFee,
          recipientName: order.recipientName,
          phoneNumber: order.phoneNumber,
          streetAddress: order.streetAddress,
          district: order.district,
          city: order.city,
          postalCode: order.postalCode,
          deliverySlotTime: order.deliverySlotTime,
          expiresAt: order.expiresAt.toISOString(),
          paymentMarkedAt: order.paymentMarkedAt ? order.paymentMarkedAt.toISOString() : null,
          items: order.items.map((it) => ({
            id: it.id,
            productName: it.productName,
            unitName: it.unitName,
            price: it.price,
            quantity: it.quantity,
            notes: it.notes,
            bundleItemsSnapshot: it.bundleItemsSnapshot,
          })),
          statusHistory: order.statusHistory.map((h) => ({
            id: h.id,
            status: h.status,
            notes: h.notes,
            createdAt: h.createdAt.toISOString(),
          })),
        }}
        waLink={waLink}
        namaQris={namaQris}
        hasQrisImage={hasQrisImage}
        waAdminLink={waAdminBatalLink}
      />
    </div>
  );
}
