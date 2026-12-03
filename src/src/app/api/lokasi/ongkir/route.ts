import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { checkRateLimit } from "@/lib/rate-limit";
import { ambilPengaturan } from "@/lib/pengaturan";
import { hitungJarak } from "@/lib/ongkir";
import { z } from "zod";

const bodySchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Rate limit: 30 per menit per user
  const rl = checkRateLimit(`lokasi-ongkir:${session.user.id}`, 30, 60000);
  if (!rl.success) {
    return NextResponse.json(
      { error: "Terlalu banyak kalkulasi ongkir. Coba lagi sebentar." },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const parsed = bodySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Koordinat tidak valid" }, { status: 400 });
    }

    const settings = await ambilPengaturan();
    if (settings.tokoLat === null || settings.tokoLng === null) {
      return NextResponse.json(
        { error: "Titik toko belum diatur oleh admin", tokoSiap: false },
        { status: 503 }
      );
    }

    const hasil = hitungJarak(
      { lat: settings.tokoLat, lng: settings.tokoLng },
      { lat: parsed.data.lat, lng: parsed.data.lng },
      settings.roadFactor,
      settings.ratePerKm
    );

    const dalamJangkauan = hasil.km <= settings.maxDistanceKm;

    // Respon hanya mengembalikan km integer dan ongkir, TANPA koordinat toko
    return NextResponse.json({
      km: hasil.km,
      ongkir: hasil.ongkir,
      dalamJangkauan,
      maxDistanceKm: settings.maxDistanceKm,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Terjadi kesalahan";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
