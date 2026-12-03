import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { simpanFotoPexels } from "@/lib/foto-pexels";
import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";

export const dynamic = "force-dynamic";

const pilihSchema = z.object({
  produkId: z.string().min(1, "Produk ID wajib diisi"),
  pexelsIds: z.array(z.number().int()).min(1, "Minimal pilih 1 foto").max(5),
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

  const parsed = pilihSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Input tidak valid" },
      { status: 400 }
    );
  }

  const { produkId, pexelsIds } = parsed.data;

  const produk = await prisma.product.findUnique({
    where: { id: produkId },
    select: { id: true, slug: true },
  });
  if (!produk) {
    return NextResponse.json({ error: "Produk tidak ditemukan" }, { status: 404 });
  }

  const currentCount = await prisma.productPhoto.count({
    where: { productId: produkId },
  });
  const sisaSlot = Math.max(0, 5 - currentCount);
  if (sisaSlot <= 0) {
    return NextResponse.json(
      { error: "Slot foto produk sudah penuh (maksimal 5 foto)." },
      { status: 400 }
    );
  }

  const targetIds = pexelsIds.slice(0, sisaSlot);
  const hasilTersimpan = [];

  for (const id of targetIds) {
    try {
      const f = await simpanFotoPexels(produkId, id, { perluDicek: false });
      hasilTersimpan.push(f);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Gagal menyimpan foto";
      return NextResponse.json({ error: msg }, { status: 500 });
    }
  }

  revalidatePath("/admin/produk");
  revalidatePath("/admin/produk/" + produk.id);
  revalidatePath("/produk/" + produk.slug);
  revalidatePath("/produk");
  revalidatePath("/");

  return NextResponse.json({
    success: true,
    terpilih: hasilTersimpan.length,
    foto: hasilTersimpan,
  });
}
