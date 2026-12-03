import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { AlertTriangle } from "lucide-react";

export async function AdminNavBanner() {
  const session = await auth();
  if (session?.user?.role !== "ADMIN") return null;

  let showBanner = false;
  try {
    const settings = await prisma.storeSettings.findUnique({
      where: { id: "toko_utama" },
      select: { tokoLat: true, tokoLng: true },
    });

    if (settings && (settings.tokoLat === null || settings.tokoLng === null)) {
      showBanner = true;
    }
  } catch {
    /* non-critical */
  }

  if (!showBanner) return null;

  return (
    <div className="bg-warning-soft border-b border-warning/20 px-4 py-2 text-caption text-warning flex items-center justify-between">
      <div className="flex items-center gap-2">
        <AlertTriangle className="w-4 h-4 shrink-0" />
        <span>
          <strong>Perhatian Admin:</strong> Titik lokasi toko belum diatur. Ongkos kirim belum bisa dihitung pembeli.
        </span>
      </div>
      <Link
        href="/admin/pengiriman"
        className="font-semibold underline hover:opacity-80 shrink-0 ml-4"
      >
        Atur Sekarang
      </Link>
    </div>
  );
}
