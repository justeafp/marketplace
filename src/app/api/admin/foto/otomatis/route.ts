import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { cariFoto, simpanFotoPexels, pembentukKueri } from "@/lib/foto-pexels";
import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";

export const dynamic = "force-dynamic";

const otomatisSchema = z.object({
  produkId: z.string().min(1, "Produk ID wajib diisi"),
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

  const parsed = otomatisSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Input tidak valid" },
      { status: 400 }
    );
  }

  const { produkId } = parsed.data;

  const produk = await prisma.product.findUnique({
    where: { id: produkId },
    select: { id: true, name: true, kataKunciFoto: true, slug: true },
  });
  if (!produk) {
    return NextResponse.json({ error: "Produk tidak ditemukan" }, { status: 404 });
  }

  const currentCount = await prisma.productPhoto.count({
    where: { productId: produkId },
  });
  if (currentCount >= 5) {
    return NextResponse.json(
      { error: "Slot foto produk sudah penuh (maksimal 5 foto)." },
      { status: 400 }
    );
  }

  const kueri = pembentukKueri(produk.kataKunciFoto, produk.name);
  if (!kueri) {
    return NextResponse.json(
      { error: "Tidak dapat menentukan kata kunci pencarian foto." },
      { status: 400 }
    );
  }

  const apiKey = process.env.PEXELS_API_KEY;
  if (!apiKey || apiKey.trim() === "") {
    return NextResponse.json({
      success: false,
      message: "Isi PEXELS_API_KEY di .env untuk pencarian otomatis",
    });
  }

  const hasil = await cariFoto(kueri);
  if (!hasil || hasil.length === 0) {
    return NextResponse.json(
      { error: `Tidak ada foto ditemukan di Pexels untuk kueri '${kueri}'.` },
      { status: 404 }
    );
  }

  try {
    // Ambil hasil pertama, simpan dengan perluDicek: true
    const foto = await simpanFotoPexels(produkId, hasil[0].id, { perluDicek: true });

    revalidatePath("/admin/produk");
    revalidatePath("/admin/produk/" + produk.id);
    revalidatePath("/produk/" + produk.slug);
    revalidatePath("/produk");
    revalidatePath("/");

    return NextResponse.json({
      success: true,
      fotoId: foto.id,
      url: foto.url,
      kreditNama: foto.kreditNama,
      perluDicek: true,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Gagal menyimpan foto otomatis";
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
