import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import { bereskanKedaluwarsa } from "@/lib/order";

export async function GET(request: NextRequest) {
  const cronSecret = process.env.CRON_SECRET;

  // Jika CRON_SECRET belum disetel, tolak semua request
  if (!cronSecret) {
    return NextResponse.json(
      { error: "CRON_SECRET tidak dikonfigurasi di server" },
      { status: 401 }
    );
  }

  const authHeader = request.headers.get("Authorization");
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return NextResponse.json(
      { error: "Header Authorization Bearer diperlukan" },
      { status: 401 }
    );
  }

  const token = authHeader.slice(7);

  // Perbandingan konstan (timingSafeEqual) untuk mencegah timing attack
  try {
    const tokenBuffer = Buffer.from(token);
    const secretBuffer = Buffer.from(cronSecret);

    if (
      tokenBuffer.length !== secretBuffer.length ||
      !crypto.timingSafeEqual(tokenBuffer, secretBuffer)
    ) {
      return NextResponse.json(
        { error: "Token otorisasi tidak valid" },
        { status: 401 }
      );
    }
  } catch {
    return NextResponse.json(
      { error: "Token otorisasi tidak valid" },
      { status: 401 }
    );
  }

  const cancelledCount = await bereskanKedaluwarsa();

  return NextResponse.json({
    success: true,
    message: `${cancelledCount} pesanan kedaluwarsa berhasil dibatalkan dan stok dikembalikan.`,
    cancelledCount,
  });
}
