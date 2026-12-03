import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { cariBalikKoordinat, periksaCacheBalik } from "@/lib/nominatim";
import { checkRateLimit } from "@/lib/rate-limit";
import { z } from "zod";

const coordSchema = z.object({
  lat: z.coerce.number().min(-90).max(90),
  lng: z.coerce.number().min(-180).max(180),
});

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const lat = searchParams.get("lat");
  const lng = searchParams.get("lng");

  const parsed = coordSchema.safeParse({ lat, lng });
  if (!parsed.success) {
    return NextResponse.json({ error: "Koordinat tidak valid" }, { status: 400 });
  }

  // Jawaban dari cache (koordinat sama, dibulatkan 4 desimal) tidak
  // dihitung ke batas per pengguna.
  const dariCache = periksaCacheBalik(parsed.data.lat, parsed.data.lng);
  if (dariCache !== null) {
    return NextResponse.json({ data: dariCache });
  }

  // Rate limit: 20 per menit per user
  const rl = checkRateLimit(`lokasi-balik:${session.user.id}`, 20, 60000);
  if (!rl.success) {
    return NextResponse.json(
      { error: "Terlalu banyak permintaan. Coba lagi sebentar." },
      { status: 429 }
    );
  }

  try {
    const hasil = await cariBalikKoordinat(parsed.data.lat, parsed.data.lng);
    return NextResponse.json({ data: hasil });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Terjadi kesalahan";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
