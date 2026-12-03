import { auth } from "@/lib/auth";
import { cariFoto } from "@/lib/foto-pexels";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

export const dynamic = "force-dynamic";

const cariSchema = z.object({
  kueri: z.string().min(1, "Kueri wajib diisi").max(100),
});

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Hak akses ditolak" }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Body JSON tidak valid" }, { status: 400 });
  }

  const parsed = cariSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Input tidak valid" },
      { status: 400 }
    );
  }

  const apiKey = process.env.PEXELS_API_KEY;
  if (!apiKey || apiKey.trim() === "") {
    return NextResponse.json({
      success: false,
      message: "Isi PEXELS_API_KEY di .env untuk pencarian otomatis",
      hasil: [],
    });
  }

  const hasil = await cariFoto(parsed.data.kueri);
  return NextResponse.json({ success: true, hasil });
}
