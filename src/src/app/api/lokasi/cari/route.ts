import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { cariAlamatNominatim, periksaCacheCari } from "@/lib/nominatim";
import { checkRateLimit } from "@/lib/rate-limit";
import { z } from "zod";

const querySchema = z.string().min(3).max(100);

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q") || "";
  const parsed = querySchema.safeParse(q);
  if (!parsed.success) {
    return NextResponse.json({ error: "Kueri pencarian tidak valid (3-100 karakter)" }, { status: 400 });
  }

  // Jawaban dari cache (kueri sama) tidak dihitung ke batas per pengguna.
  const dariCache = periksaCacheCari(parsed.data);
  if (dariCache !== null) {
    return NextResponse.json({ data: dariCache });
  }

  // Rate limit: 20 per menit per user
  const rl = checkRateLimit(`lokasi-cari:${session.user.id}`, 20, 60000);
  if (!rl.success) {
    return NextResponse.json(
      { error: "Terlalu banyak permintaan. Coba lagi sebentar." },
      { status: 429 }
    );
  }

  try {
    const hasil = await cariAlamatNominatim(parsed.data);
    return NextResponse.json({ data: hasil });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Terjadi kesalahan";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
