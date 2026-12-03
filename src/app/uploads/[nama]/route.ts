import { NextRequest } from "next/server";
import fs from "node:fs";
import path from "node:path";
import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const PATTERN_NAMA = /^[a-z0-9-]+\.(jpg|png|webp)$/;

const JENIS_CONTENT: Record<string, string> = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ nama: string }> },
) {
  const { nama } = await params;

  if (!PATTERN_NAMA.test(nama)) {
    return new NextResponse("Tidak ditemukan", { status: 404 });
  }

  // Cegah path traversal
  const aman = path.basename(nama);
  if (aman !== nama) {
    return new NextResponse("Tidak ditemukan", { status: 404 });
  }

  const filePath = path.join(process.cwd(), "uploads", aman);
  if (!fs.existsSync(filePath)) {
    return new NextResponse("Tidak ditemukan", { status: 404 });
  }

  const bytes = fs.readFileSync(filePath);
  const ekst = nama.split(".").pop()!;

  return new NextResponse(bytes, {
    status: 200,
    headers: {
      "Content-Type": JENIS_CONTENT[ekst] || "application/octet-stream",
      "Content-Length": String(bytes.length),
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
