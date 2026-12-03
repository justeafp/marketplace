import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { getTodayWIB, formatRupiah } from "@/lib/format";
import { OrderStatus } from "@/lib/order";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { AdminCard } from "@/components/admin/AdminCard";
import {
  AlertCircle,
  ArrowRight,
  ClipboardList,
  Clock3,
  PackageCheck,
  Truck,
  TrendingUp,
  Users,
  ShoppingBag,
  BarChart3,
} from "lucide-react";

/** Hitung range 7 hari terakhir berdasarkan WIB */
function getLast7DaysWIB(): { start: Date; end: Date; labels: string[] } {
  const now = new Date();
  const labels: string[] = [];

  // Hari ini WIB
  const todayParts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);

  const todayEnd = new Date(`${todayParts}T23:59:59.999+07:00`);

  // 6 hari lalu + hari ini = 7 hari
  const startDate = new Date(todayEnd);
  startDate.setDate(startDate.getDate() - 6);
  const start = new Date(
    `${startDate.toISOString().slice(0, 10)}T00:00:00.000+07:00`
  );

  for (let i = 6; i >= 0; i--) {
    const d = new Date(todayEnd);
    d.setDate(d.getDate() - i);
    labels.push(
      new Intl.DateTimeFormat("id-ID", {
        timeZone: "Asia/Jakarta",
        day: "numeric",
        month: "short",
      }).format(d)
    );
  }

  return { start, end: todayEnd, labels };
}

/** Hitung range bulan ini WIB */
function getBulanIniWIB(): { start: Date; end: Date } {
  const now = new Date();
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);

  const [y, m] = parts.split("-");
  const start = new Date(`${y}-${m}-01T00:00:00.000+07:00`);
  const end = new Date(`${parts}T23:59:59.999+07:00`);
  return { start, end };
}

export default async function AdminBerandaPage() {
  const hariIni = getTodayWIB();
  const bulanIni = getBulanIniWIB();
  const range7 = getLast7DaysWIB();

  // Semua query paralel
  const [
    perluDicek,
    menungguBayar,
    diproses,
    dikemas,
    pesananHariIni,
    pesananSelesaiHariIni,
    totalPemasukanHariIni,
    pesananSelesaiBulanIni,
    totalPemasukanBulanIni,
    totalModalBulanIni,
    totalUsers,
    usersRegistrasiBulanIni,
    totalProdukAktif,
    totalPesananBatal,
    pesanan7Hari,
    settings,
  ] = await Promise.all([
    // Status kartu
    prisma.order.count({
      where: {
        status: OrderStatus.MENUNGGU_PEMBAYARAN,
        paymentMarkedAt: { not: null },
      },
    }),
    prisma.order.count({
      where: {
        status: OrderStatus.MENUNGGU_PEMBAYARAN,
        paymentMarkedAt: null,
      },
    }),
    prisma.order.count({ where: { status: OrderStatus.DIPROSES } }),
    prisma.order.count({ where: { status: OrderStatus.DIKEMAS } }),

    // Pesanan hari ini
    prisma.order.count({
      where: { createdAt: { gte: hariIni.start, lte: hariIni.end } },
    }),

    // Pesanan selesai hari ini
    prisma.order.count({
      where: {
        status: OrderStatus.SELESAI,
        updatedAt: { gte: hariIni.start, lte: hariIni.end },
      },
    }),

    // Total pemasukan hari ini (pesanan SELESAI)
    prisma.order.aggregate({
      _sum: { total: true },
      where: {
        status: OrderStatus.SELESAI,
        updatedAt: { gte: hariIni.start, lte: hariIni.end },
      },
    }),

    // Pesanan selesai bulan ini
    prisma.order.count({
      where: {
        status: OrderStatus.SELESAI,
        updatedAt: { gte: bulanIni.start, lte: bulanIni.end },
      },
    }),

    // Total pemasukan bulan ini
    prisma.order.aggregate({
      _sum: { total: true },
      where: {
        status: OrderStatus.SELESAI,
        updatedAt: { gte: bulanIni.start, lte: bulanIni.end },
      },
    }),

    // Total "modal" bulan ini = subtotal pesanan selesai (harga pokok/subtotal sebelum ongkir)
    prisma.order.aggregate({
      _sum: { subtotal: true },
      where: {
        status: OrderStatus.SELESAI,
        updatedAt: { gte: bulanIni.start, lte: bulanIni.end },
      },
    }),

    // User terdaftar
    prisma.user.count(),
    prisma.user.count({
      where: { createdAt: { gte: bulanIni.start, lte: bulanIni.end } },
    }),

    // Produk aktif
    prisma.product.count({ where: { active: true } }),

    // Pesanan batal bulan ini
    prisma.order.count({
      where: {
        status: OrderStatus.DIBATALKAN,
        updatedAt: { gte: bulanIni.start, lte: bulanIni.end },
      },
    }),

    // Pesanan SELESAI 7 hari terakhir (untuk tabel)
    prisma.order.findMany({
      where: {
        status: OrderStatus.SELESAI,
        updatedAt: { gte: range7.start, lte: range7.end },
      },
      select: { total: true, updatedAt: true },
    }),

    // Pengaturan toko
    (async () => {
      const { ambilPengaturan } = await import("@/lib/pengaturan");
      return ambilPengaturan();
    })(),
  ]);

  const tokoSiap = settings.tokoLat !== null && settings.tokoLng !== null;
  const pemasukanHariIni = totalPemasukanHariIni._sum.total ?? 0;
  const pemasukanBulanIni = totalPemasukanBulanIni._sum.total ?? 0;
  const modalBulanIni = totalModalBulanIni._sum.subtotal ?? 0;

  // Hitung pemasukan per hari (7 hari terakhir)
  const pemasukanPerHari: number[] = Array(7).fill(0);
  const pesananPerHari: number[] = Array(7).fill(0);
  for (const p of pesanan7Hari) {
    const hari = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Jakarta",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(p.updatedAt);
    const startStr = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Jakarta",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(range7.start);
    const diff = Math.floor(
      (new Date(hari).getTime() - new Date(startStr).getTime()) /
        (1000 * 60 * 60 * 24)
    );
    if (diff >= 0 && diff < 7) {
      pemasukanPerHari[diff] += p.total;
      pesananPerHari[diff] += 1;
    }
  }

  const kartu = [
    {
      label: "Perlu dicek",
      angka: perluDicek,
      href: "/admin/pesanan?tab=perlu_dicek",
      Ikon: ClipboardList,
      warna: "text-warning",
    },
    {
      label: "Menunggu bayar",
      angka: menungguBayar,
      href: "/admin/pesanan?tab=MENUNGGU_PEMBAYARAN",
      Ikon: Clock3,
      warna: "text-muted",
    },
    {
      label: "Pesanan hari ini",
      angka: pesananHariIni,
      href: "/admin/pesanan",
      Ikon: PackageCheck,
      warna: "text-primary",
    },
    {
      label: "Perlu dikirim",
      angka: diproses + dikemas,
      href: "/admin/pesanan?tab=DIKEMAS",
      Ikon: Truck,
      warna: "text-info",
    },
  ];

  const maxPemasukan = Math.max(...pemasukanPerHari, 1);

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6">
      <AdminPageHeader
        judul="Ringkasan Panel"
        deskripsi="Pantau pesanan, pemasukan, dan statistik toko dari satu tempat."
      />

      {!tokoSiap && (
        <Link
          href="/admin/pengiriman"
          className="flex items-start gap-2 rounded-xl border border-warning/20 bg-warning-soft p-3 text-caption text-warning"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            Titik toko belum diatur. Klik di sini untuk menentukan titik di
            peta.
          </span>
          <ArrowRight className="ml-auto h-4 w-4 shrink-0" />
        </Link>
      )}

      {/* ── Kartu Status Pesanan ── */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {kartu.map(({ label, angka, href, Ikon, warna }) => (
          <Link key={label} href={href} className="rounded-xl">
            <AdminCard className="h-full transition-colors hover:bg-surface-2">
              <div
                className={`flex items-center gap-2 text-caption ${warna}`}
              >
                <Ikon className="h-4 w-4" /> {label}
              </div>
              <p className="mt-2 text-h2 font-bold tabular-nums text-fg">
                {angka}
              </p>
            </AdminCard>
          </Link>
        ))}
      </div>

      {/* ── Pemasukan Hari Ini & Bulan Ini ── */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <AdminCard>
          <div className="flex items-center gap-2 text-caption text-primary">
            <TrendingUp className="h-4 w-4" /> Pemasukan Hari Ini
          </div>
          <p className="mt-2 text-h2 font-bold tabular-nums text-fg">
            {formatRupiah(pemasukanHariIni)}
          </p>
          <p className="mt-1 text-caption text-muted">
            {pesananSelesaiHariIni} pesanan selesai
          </p>
        </AdminCard>

        <AdminCard>
          <div className="flex items-center gap-2 text-caption text-primary">
            <BarChart3 className="h-4 w-4" /> Pemasukan Bulan Ini
          </div>
          <p className="mt-2 text-h2 font-bold tabular-nums text-fg">
            {formatRupiah(pemasukanBulanIni)}
          </p>
          <p className="mt-1 text-caption text-muted">
            {pesananSelesaiBulanIni} pesanan selesai
          </p>
        </AdminCard>

        <AdminCard>
          <div className="flex items-center gap-2 text-caption text-muted">
            <ShoppingBag className="h-4 w-4" /> Subtotal Produk (Bulan Ini)
          </div>
          <p className="mt-2 text-h2 font-bold tabular-nums text-fg">
            {formatRupiah(modalBulanIni)}
          </p>
          <p className="mt-1 text-caption text-muted">
            Ongkir:{" "}
            {formatRupiah(pemasukanBulanIni - modalBulanIni)}
          </p>
        </AdminCard>
      </div>

      {/* ── Diagram Batang Pemasukan 7 Hari ── */}
      <AdminCard>
        <h2 className="text-body font-semibold text-fg mb-4">
          Pemasukan 7 Hari Terakhir
        </h2>
        <div className="flex items-end gap-1.5 sm:gap-2 h-40">
          {pemasukanPerHari.map((val, i) => {
            const pct = val > 0 ? Math.max((val / maxPemasukan) * 100, 8) : 4;
            return (
              <div
                key={i}
                className="flex h-full flex-1 flex-col items-center gap-1"
              >
                <span className="text-[10px] tabular-nums text-muted hidden sm:block">
                  {val > 0
                    ? val >= 1_000_000
                      ? `${(val / 1_000_000).toFixed(1)}jt`
                      : val >= 1_000
                        ? `${(val / 1_000).toFixed(0)}rb`
                        : formatRupiah(val)
                    : "-"}
                </span>
                <div className="flex w-full flex-1 items-end">
                  <div
                    className={`w-full rounded-t-md transition-all ${
                      val > 0 ? "bg-primary/80" : "bg-surface-2"
                    }`}
                    style={{ height: `${pct}%` }}
                  />
                </div>
                <span className="text-[10px] text-muted truncate w-full text-center">
                  {range7.labels[i]}
                </span>
              </div>
            );
          })}
        </div>
      </AdminCard>

      {/* ── Tabel Rekap ── */}
      <AdminCard>
        <h2 className="text-body font-semibold text-fg mb-4">
          Rekap Bulan Ini
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-caption">
            <thead>
              <tr className="border-b border-line text-left text-muted">
                <th className="pb-2 pr-4 font-medium">Metrik</th>
                <th className="pb-2 text-right font-medium">Jumlah</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              <tr>
                <td className="py-2.5 pr-4 flex items-center gap-2">
                  <TrendingUp className="h-3.5 w-3.5 text-primary" />
                  Pemasukan (total pesanan selesai)
                </td>
                <td className="py-2.5 text-right font-semibold tabular-nums text-fg">
                  {formatRupiah(pemasukanBulanIni)}
                </td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 flex items-center gap-2">
                  <ShoppingBag className="h-3.5 w-3.5 text-muted" />
                  Subtotal produk terjual
                </td>
                <td className="py-2.5 text-right tabular-nums text-fg">
                  {formatRupiah(modalBulanIni)}
                </td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 flex items-center gap-2">
                  <Truck className="h-3.5 w-3.5 text-info" />
                  Total ongkir
                </td>
                <td className="py-2.5 text-right tabular-nums text-fg">
                  {formatRupiah(pemasukanBulanIni - modalBulanIni)}
                </td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 flex items-center gap-2">
                  <PackageCheck className="h-3.5 w-3.5 text-primary" />
                  Pesanan selesai
                </td>
                <td className="py-2.5 text-right tabular-nums text-fg">
                  {pesananSelesaiBulanIni}
                </td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 flex items-center gap-2">
                  <AlertCircle className="h-3.5 w-3.5 text-danger" />
                  Pesanan dibatalkan
                </td>
                <td className="py-2.5 text-right tabular-nums text-fg">
                  {totalPesananBatal}
                </td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 flex items-center gap-2">
                  <Users className="h-3.5 w-3.5 text-primary" />
                  Total pengguna terdaftar
                </td>
                <td className="py-2.5 text-right tabular-nums text-fg">
                  {totalUsers}
                </td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 flex items-center gap-2">
                  <Users className="h-3.5 w-3.5 text-primary" />
                  Registrasi baru bulan ini
                </td>
                <td className="py-2.5 text-right tabular-nums text-fg">
                  {usersRegistrasiBulanIni}
                </td>
              </tr>
              <tr>
                <td className="py-2.5 pr-4 flex items-center gap-2">
                  <ShoppingBag className="h-3.5 w-3.5 text-primary" />
                  Produk aktif
                </td>
                <td className="py-2.5 text-right tabular-nums text-fg">
                  {totalProdukAktif}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </AdminCard>

      {/* ── Tabel Detail Pesanan 7 Hari ── */}
      <AdminCard>
        <h2 className="text-body font-semibold text-fg mb-4">
          Detail Harian (7 Hari Terakhir)
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-caption">
            <thead>
              <tr className="border-b border-line text-left text-muted">
                <th className="pb-2 pr-4 font-medium">Tanggal</th>
                <th className="pb-2 text-right font-medium">Pesanan</th>
                <th className="pb-2 text-right font-medium">Pemasukan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {range7.labels.map((label, i) => (
                <tr key={i}>
                  <td className="py-2.5 pr-4 text-fg">{label}</td>
                  <td className="py-2.5 text-right tabular-nums text-fg">
                    {pesananPerHari[i]}
                  </td>
                  <td className="py-2.5 text-right tabular-nums text-fg">
                    {formatRupiah(pemasukanPerHari[i])}
                  </td>
                </tr>
              ))}
              <tr className="font-semibold">
                <td className="py-2.5 pr-4 text-fg">Total</td>
                <td className="py-2.5 text-right tabular-nums text-fg">
                  {pesananPerHari.reduce((a, b) => a + b, 0)}
                </td>
                <td className="py-2.5 text-right tabular-nums text-fg">
                  {formatRupiah(
                    pemasukanPerHari.reduce((a, b) => a + b, 0)
                  )}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </AdminCard>
    </div>
  );
}
