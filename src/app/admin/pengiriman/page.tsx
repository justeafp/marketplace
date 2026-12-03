import { notFound } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { ambilPengaturan } from "@/lib/pengaturan";
import { AdminPengirimanClient } from "./AdminPengirimanClient";

export default async function AdminPengirimanPage() {
  const session = await auth();
  if (!session?.user || session.user.role !== "ADMIN") {
    notFound();
  }

  const [settings, liburList] = await Promise.all([
    ambilPengaturan(),
    prisma.tanggalLibur.findMany({
      orderBy: { date: "asc" },
    }),
  ]);

  // Alamat toko dari env — hanya dikirim ke halaman admin ini, tidak muncul di client lain
  const tokoAlamatHint = process.env.TOKO_ALAMAT
    ? `Cari: ${process.env.TOKO_ALAMAT}`
    : "";

  return (
    <AdminPengirimanClient
      settings={settings}
      liburList={liburList.map((l) => ({
        id: l.id,
        date: l.date.toISOString().slice(0, 10),
        reason: l.reason,
      }))}
      tokoSudahDiatur={settings.tokoLat !== null && settings.tokoLng !== null}
      tokoAlamatHint={tokoAlamatHint}
    />
  );
}
