import { notFound } from "next/navigation";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatRupiah } from "@/lib/format";
import { bereskanKedaluwarsa, OrderStatus } from "@/lib/order";
import { getStatusBadge } from "@/app/pesanan/[id]/page";
import { Card } from "@/components/ui/Card";
import { CheckCircle2, ChevronLeft, ChevronRight } from "lucide-react";

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; page?: string }>;
}) {
  const session = await auth();

  // Wajib role ADMIN
  if (!session?.user?.id || session.user.role !== "ADMIN") {
    notFound();
  }

  // Panggil penyelesaian pesanan kedaluwarsa di awal halaman
  await bereskanKedaluwarsa();

  const { tab = "perlu_dicek", page = "1" } = await searchParams;
  const currentPage = Math.max(1, parseInt(page, 10) || 1);
  const pageSize = 20;

  // Filter status berdasarkan tab
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const whereClause: any = {};
  if (tab === "perlu_dicek") {
    whereClause.status = OrderStatus.MENUNGGU_PEMBAYARAN;
    whereClause.paymentMarkedAt = { not: null };
  } else if (tab === "MENUNGGU_PEMBAYARAN") {
    whereClause.status = OrderStatus.MENUNGGU_PEMBAYARAN;
  } else if (tab === "DIPROSES") {
    whereClause.status = OrderStatus.DIPROSES;
  } else if (tab === "DIKEMAS") {
    whereClause.status = OrderStatus.DIKEMAS;
  } else if (tab === "DIKIRIM") {
    whereClause.status = OrderStatus.DIKIRIM;
  } else if (tab === "SELESAI") {
    whereClause.status = OrderStatus.SELESAI;
  } else if (tab === "DIBATALKAN") {
    whereClause.status = OrderStatus.DIBATALKAN;
  }

  const [orders, totalOrders] = await Promise.all([
    prisma.order.findMany({
      where: whereClause,
      orderBy: { createdAt: "desc" },
      skip: (currentPage - 1) * pageSize,
      take: pageSize,
      include: {
        user: { select: { name: true, email: true } },
      },
    }),
    prisma.order.count({ where: whereClause }),
  ]);

  const totalPages = Math.ceil(totalOrders / pageSize) || 1;

  const tabs = [
    { id: "perlu_dicek", label: "Perlu Dicek" },
    { id: "MENUNGGU_PEMBAYARAN", label: "Menunggu Bayar" },
    { id: "DIPROSES", label: "Diproses" },
    { id: "DIKEMAS", label: "Dikemas" },
    { id: "DIKIRIM", label: "Dikirim" },
    { id: "SELESAI", label: "Selesai" },
    { id: "DIBATALKAN", label: "Dibatalkan" },
  ];

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 md:py-8 space-y-6">
      <div className="space-y-1">
        <h1 className="text-h1 text-fg">Kelola Pesanan Pelanggan</h1>
        <p className="text-caption text-muted">
          Periksa konfirmasi bukti pembayaran QRIS dan perbarui status operasional
        </p>
      </div>

      {/* Tabs Filter */}
      <div className="flex gap-1.5 overflow-x-auto pb-2 border-b border-line">
        {tabs.map((t) => {
          const isActive = tab === t.id;
          return (
            <Link
              key={t.id}
              href={`/admin/pesanan?tab=${t.id}`}
              className={`btn-interaktif px-3.5 py-2 rounded-[10px] text-caption font-semibold whitespace-nowrap transition-colors ${
                isActive
                  ? "bg-primary text-primary-fg"
                  : "bg-surface border border-line text-muted hover:text-fg hover:bg-surface-2"
              }`}
            >
              {t.label}
            </Link>
          );
        })}
      </div>

      {/* Daftar Pesanan */}
      {orders.length === 0 ? (
        <Card className="p-10 text-center">
          <p className="text-body text-muted">
            Tidak ada pesanan pada kategori ini.
          </p>
        </Card>
      ) : (
        <div className="space-y-3">
          {/* Tampilan Desktop: Tabel Bersih */}
          <div className="hidden md:block overflow-hidden rounded-xl border border-line bg-surface">
            <table className="w-full text-left text-body border-collapse">
              <thead>
                <tr className="border-b border-line bg-surface-2 text-caption text-muted font-medium">
                  <th className="p-3.5">Nomor Pesanan</th>
                  <th className="p-3.5">Pelanggan</th>
                  <th className="p-3.5">Total</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5">Waktu (WIB)</th>
                  <th className="p-3.5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line text-caption">
                {orders.map((o) => (
                  <tr key={o.id} className="hover:bg-bg transition-colors">
                    <td className="p-3.5 font-bold text-fg">{o.orderNumber}</td>
                    <td className="p-3.5">
                      <span className="font-medium text-fg block">
                        {o.recipientName}
                      </span>
                      <span className="text-[11px] text-muted block">
                        {o.user.name || o.user.email}
                      </span>
                    </td>
                    <td className="p-3.5 font-bold text-fg tabular-nums">
                      {formatRupiah(o.total)}
                    </td>
                    <td className="p-3.5">
                      <div className="flex flex-col gap-1 items-start">
                        {getStatusBadge(o.status)}
                        {o.paymentMarkedAt && (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary">
                            <CheckCircle2 className="w-3 h-3" />
                            Bukti dikirim
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="p-3.5 text-muted">
                      {new Date(o.createdAt).toLocaleString("id-ID", {
                        timeZone: "Asia/Jakarta",
                        dateStyle: "short",
                        timeStyle: "short",
                      })}{" "}
                      WIB
                    </td>
                    <td className="p-3.5 text-right">
                      <Link
                        href={`/admin/pesanan/${o.id}`}
                        className="btn-interaktif inline-flex items-center px-3 py-1.5 rounded-lg border border-line bg-surface hover:bg-surface-2 text-primary font-semibold text-caption"
                      >
                        Kelola
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Tampilan HP: Kartu Responsif */}
          <div className="md:hidden space-y-3">
            {orders.map((o) => (
              <Card key={o.id} className="p-4 space-y-2.5">
                <div className="flex items-center justify-between border-b border-line pb-2">
                  <span className="font-bold text-body text-fg">{o.orderNumber}</span>
                  {getStatusBadge(o.status)}
                </div>

                <div className="space-y-1 text-caption text-fg">
                  <p>
                    <span className="text-muted">Pelanggan:</span>{" "}
                    <strong>{o.recipientName}</strong>
                  </p>
                  <p>
                    <span className="text-muted">Total:</span>{" "}
                    <strong className="text-primary tabular-nums">{formatRupiah(o.total)}</strong>
                  </p>
                  <p className="text-[11px] text-muted">
                    {new Date(o.createdAt).toLocaleString("id-ID", {
                      timeZone: "Asia/Jakarta",
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}{" "}
                    WIB
                  </p>
                  {o.paymentMarkedAt && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary pt-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Bukti pembayaran ditandai terkirim
                    </span>
                  )}
                </div>

                <div className="pt-2 border-t border-line flex justify-end">
                  <Link
                    href={`/admin/pesanan/${o.id}`}
                    className="btn-interaktif inline-flex items-center px-4 py-2 rounded-lg bg-primary text-primary-fg font-semibold text-caption"
                  >
                    Kelola Pesanan
                  </Link>
                </div>
              </Card>
            ))}
          </div>

          {/* Paginasi 20 item */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-4">
              <span className="text-caption text-muted">
                Halaman {currentPage} dari {totalPages} ({totalOrders} pesanan)
              </span>
              <div className="flex items-center gap-2">
                {currentPage > 1 && (
                  <Link
                    href={`/admin/pesanan?tab=${tab}&page=${currentPage - 1}`}
                    className="btn-interaktif p-2 rounded-lg border border-line bg-surface text-fg"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </Link>
                )}
                {currentPage < totalPages && (
                  <Link
                    href={`/admin/pesanan?tab=${tab}&page=${currentPage + 1}`}
                    className="btn-interaktif p-2 rounded-lg border border-line bg-surface text-fg"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </Link>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
