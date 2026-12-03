import { notFound } from "next/navigation";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { formatRupiah } from "@/lib/format";
import { bereskanKedaluwarsa, OrderStatus, normalisasiTelepon } from "@/lib/order";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { AdminEmpty } from "@/components/admin/AdminCard";
import { AdminTable, AdminStatusBadge } from "@/components/admin/AdminTable";
import { AdminTerimaButton } from "@/components/admin/AdminOrderActions";
import { CheckCircle2, ChevronLeft, ChevronRight, Search, AlertCircle } from "lucide-react";

export default async function AdminOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; page?: string; q?: string }>;
}) {
  const session = await auth();

  // Wajib role ADMIN
  if (!session?.user?.id || session.user.role !== "ADMIN") {
    notFound();
  }

  // Panggil penyelesaian pesanan kedaluwarsa di awal halaman
  await bereskanKedaluwarsa();

  const { tab = "semua", page = "1", q = "" } = await searchParams;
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

  // Filter pencarian: nomor pesanan atau telepon (6+ digit buang 0/62/+62)
  const trimmedQ = q.trim();
  if (trimmedQ) {
    const digits = trimmedQ.replace(/\D/g, "");
    if (digits.length >= 6) {
      const cleanPhone = normalisasiTelepon(trimmedQ);
      whereClause.OR = [
        { phoneNumber: { contains: cleanPhone } },
        { orderNumber: { contains: trimmedQ.toUpperCase() } },
      ];
    } else {
      whereClause.orderNumber = { contains: trimmedQ.toUpperCase() };
    }
  }

  const [
    orders,
    totalOrders,
    perluDicekCount,
    menungguBayarCount,
    diprosesCount,
    selesaiCount,
  ] = await Promise.all([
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
    prisma.order.count({
      where: {
        status: OrderStatus.MENUNGGU_PEMBAYARAN,
        paymentMarkedAt: { not: null },
      },
    }),
    prisma.order.count({
      where: { status: OrderStatus.MENUNGGU_PEMBAYARAN },
    }),
    prisma.order.count({
      where: {
        status: {
          in: [OrderStatus.DIPROSES, OrderStatus.DIKEMAS, OrderStatus.DIKIRIM],
        },
      },
    }),
    prisma.order.count({
      where: { status: OrderStatus.SELESAI },
    }),
  ]);

  const totalPages = Math.ceil(totalOrders / pageSize) || 1;

  const tabs = [
    { id: "semua", label: "Semua" },
    {
      id: "perlu_dicek",
      label: "Perlu Dicek",
      badge: perluDicekCount > 0 ? perluDicekCount : undefined,
    },
    { id: "MENUNGGU_PEMBAYARAN", label: "Menunggu Bayar" },
    { id: "DIPROSES", label: "Diproses" },
    { id: "DIKEMAS", label: "Dikemas" },
    { id: "DIKIRIM", label: "Dikirim" },
    { id: "SELESAI", label: "Selesai" },
    { id: "DIBATALKAN", label: "Dibatalkan" },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6">
      <AdminPageHeader
        judul="Kelola Pesanan Pelanggan"
        deskripsi="Periksa konfirmasi bukti pembayaran QRIS dan perbarui status operasional"
      />

      {/* Ringkasan di atas daftar pesanan */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Link
          href="/admin/pesanan?tab=perlu_dicek"
          className={`btn-interaktif p-3.5 rounded-xl border transition-all ${
            perluDicekCount > 0
              ? "border-warning bg-warning-soft/30 hover:bg-warning-soft/50"
              : "border-line bg-surface hover:bg-surface-2"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-caption font-semibold text-fg">Perlu Dicek</span>
            {perluDicekCount > 0 && <AlertCircle className="w-4 h-4 text-warning" />}
          </div>
          <div className="mt-1 text-2xl font-bold text-fg tabular-nums">
            {perluDicekCount}
          </div>
          <p className="text-[11px] text-muted">Bukti transfer baru</p>
        </Link>

        <Link
          href="/admin/pesanan?tab=MENUNGGU_PEMBAYARAN"
          className="btn-interaktif p-3.5 rounded-xl border border-line bg-surface hover:bg-surface-2 transition-colors"
        >
          <span className="text-caption font-semibold text-fg">Menunggu Bayar</span>
          <div className="mt-1 text-2xl font-bold text-fg tabular-nums">
            {menungguBayarCount}
          </div>
          <p className="text-[11px] text-muted">Belum konfirmasi</p>
        </Link>

        <Link
          href="/admin/pesanan?tab=DIPROSES"
          className="btn-interaktif p-3.5 rounded-xl border border-line bg-surface hover:bg-surface-2 transition-colors"
        >
          <span className="text-caption font-semibold text-fg">Diproses & Kirim</span>
          <div className="mt-1 text-2xl font-bold text-fg tabular-nums">
            {diprosesCount}
          </div>
          <p className="text-[11px] text-muted">Sedang disiapkan</p>
        </Link>

        <Link
          href="/admin/pesanan?tab=SELESAI"
          className="btn-interaktif p-3.5 rounded-xl border border-line bg-surface hover:bg-surface-2 transition-colors"
        >
          <span className="text-caption font-semibold text-fg">Selesai</span>
          <div className="mt-1 text-2xl font-bold text-fg tabular-nums">
            {selesaiCount}
          </div>
          <p className="text-[11px] text-muted">Transaksi tuntas</p>
        </Link>
      </div>

      {/* Form Pencarian */}
      <form method="GET" action="/admin/pesanan" className="flex flex-col sm:flex-row gap-2">
        <input type="hidden" name="tab" value={tab} />
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted pointer-events-none" />
          <input
            type="search"
            name="q"
            defaultValue={q}
            placeholder="Cari nomor pesanan (RNS-...) atau telepon pelanggan..."
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-line bg-surface text-caption text-fg focus:outline-none focus:border-primary"
          />
        </div>
        <div className="flex gap-2">
          <button
            type="submit"
            className="btn-interaktif px-4 py-2 rounded-lg bg-primary text-primary-fg font-semibold text-caption"
          >
            Cari
          </button>
          {trimmedQ && (
            <Link
              href={`/admin/pesanan?tab=${tab}`}
              className="btn-interaktif px-3 py-2 rounded-lg border border-line bg-surface hover:bg-surface-2 text-muted font-medium text-caption"
            >
              Reset
            </Link>
          )}
        </div>
      </form>

      {/* Tabs Filter */}
      <div className="flex gap-1.5 overflow-x-auto pb-2 border-b border-line">
        {tabs.map((t) => {
          const isActive = tab === t.id;
          const searchParamStr = trimmedQ ? `&q=${encodeURIComponent(trimmedQ)}` : "";
          return (
            <Link
              key={t.id}
              href={`/admin/pesanan?tab=${t.id}${searchParamStr}`}
              className={`btn-interaktif inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] text-caption font-semibold whitespace-nowrap transition-colors ${
                isActive
                  ? "bg-primary text-primary-fg"
                  : "bg-surface border border-line text-muted hover:text-fg hover:bg-surface-2"
              }`}
            >
              <span>{t.label}</span>
              {t.badge ? (
                <span
                  className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold ${
                    isActive ? "bg-primary-fg text-primary" : "bg-warning text-primary-fg"
                  }`}
                >
                  {t.badge}
                </span>
              ) : null}
            </Link>
          );
        })}
      </div>

      {/* Daftar Pesanan */}
      {orders.length === 0 ? (
        <AdminEmpty pesan="Tidak ada pesanan pada kriteria ini." />
      ) : (
        <div className="space-y-3">
          <AdminTable
            headers={["Nomor Pesanan", "Pelanggan", "Total", "Status", "Waktu (WIB)", "Aksi"]}
            kartuMobile={orders.map((o) => (
              <div key={o.id} className="rounded-xl border border-line bg-surface p-4 space-y-2.5">
                <div className="flex items-center justify-between border-b border-line pb-2">
                  <span className="font-bold text-body text-fg">{o.orderNumber}</span>
                  <AdminStatusBadge status={o.status} />
                </div>

                <div className="space-y-1 text-caption text-fg">
                  <p>
                    <span className="text-muted">Pelanggan:</span>{" "}
                    <strong>{o.recipientName}</strong>
                  </p>
                  <p>
                    <span className="text-muted">Telepon:</span>{" "}
                    <span className="tabular-nums">{o.phoneNumber}</span>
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

                <div className="pt-2 border-t border-line flex justify-end gap-2">
                  {tab === "perlu_dicek" && (
                    <AdminTerimaButton
                      orderId={o.id}
                      orderNumber={o.orderNumber}
                      recipientName={o.recipientName}
                      total={o.total}
                      paymentMarkedAt={o.paymentMarkedAt}
                      phoneNumber={o.phoneNumber}
                      deliveryDate={o.deliveryDate}
                      deliverySlotTime={o.deliverySlotTime}
                    />
                  )}
                  <Link
                    href={`/admin/pesanan/${o.id}`}
                    className="btn-interaktif inline-flex items-center px-4 py-2 rounded-lg bg-surface border border-line hover:bg-surface-2 text-fg font-semibold text-caption"
                  >
                    Kelola
                  </Link>
                </div>
              </div>
            ))}
          >
            {orders.map((o) => (
              <tr key={o.id} className="hover:bg-bg transition-colors">
                <td className="p-3.5 font-bold text-fg">{o.orderNumber}</td>
                <td className="p-3.5">
                  <span className="font-medium text-fg block">
                    {o.recipientName}
                  </span>
                  <span className="text-[11px] text-muted block tabular-nums">
                    {o.phoneNumber}
                  </span>
                </td>
                <td className="p-3.5 font-bold text-fg tabular-nums">
                  {formatRupiah(o.total)}
                </td>
                <td className="p-3.5">
                  <div className="flex flex-col gap-1 items-start">
                    <AdminStatusBadge status={o.status} />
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
                  <div className="flex items-center justify-end gap-2">
                    {tab === "perlu_dicek" && (
                      <AdminTerimaButton
                        orderId={o.id}
                        orderNumber={o.orderNumber}
                        recipientName={o.recipientName}
                        total={o.total}
                        paymentMarkedAt={o.paymentMarkedAt}
                        phoneNumber={o.phoneNumber}
                        deliveryDate={o.deliveryDate}
                        deliverySlotTime={o.deliverySlotTime}
                      />
                    )}
                    <Link
                      href={`/admin/pesanan/${o.id}`}
                      className="btn-interaktif inline-flex items-center px-3 py-1.5 rounded-lg border border-line bg-surface hover:bg-surface-2 text-primary font-semibold text-caption"
                    >
                      Kelola
                    </Link>
                  </div>
                </td>
              </tr>
            ))}
          </AdminTable>

          {/* Paginasi 20 item */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-4">
              <span className="text-caption text-muted">
                Halaman {currentPage} dari {totalPages} ({totalOrders} pesanan)
              </span>
              <div className="flex items-center gap-2">
                {currentPage > 1 && (
                  <Link
                    href={`/admin/pesanan?tab=${tab}&page=${currentPage - 1}${
                      trimmedQ ? `&q=${encodeURIComponent(trimmedQ)}` : ""
                    }`}
                    className="btn-interaktif p-2 rounded-lg border border-line bg-surface text-fg"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </Link>
                )}
                {currentPage < totalPages && (
                  <Link
                    href={`/admin/pesanan?tab=${tab}&page=${currentPage + 1}${
                      trimmedQ ? `&q=${encodeURIComponent(trimmedQ)}` : ""
                    }`}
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
