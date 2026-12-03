import { simpanFoto, UKURAN_MAKS } from "@/lib/upload";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Hak akses ditolak" }, { status: 403 });
  }

  const productId = req.headers.get("x-produk-id");
  if (!productId) {
    return NextResponse.json({ error: "Produk ID wajib (header x-produk-id)" }, { status: 400 });
  }

  const produk = await prisma.product.findUnique({ where: { id: productId } });
  if (!produk) {
    return NextResponse.json({ error: "Produk tidak ditemukan" }, { status: 404 });
  }

  let buffer: Buffer;
  try {
    buffer = Buffer.from(await req.arrayBuffer());
  } catch {
    return NextResponse.json({ error: "Membaca foto gagal" }, { status: 400 });
  }

  if (buffer.length > UKURAN_MAKS) {
    return NextResponse.json({ error: "Ukuran foto melebihi 2 MB" }, { status: 400 });
  }

  const jumlahFoto = await prisma.productPhoto.count({ where: { productId } });
  if (jumlahFoto >= 5) {
    return NextResponse.json({ error: "Maksimal 5 foto per produk" }, { status: 400 });
  }

  try {
    const { nama } = await simpanFoto(buffer);
    const urutan = jumlahFoto + 1;
    const foto = await prisma.productPhoto.create({
      data: { productId, url: "/uploads/" + nama, urutan },
    });

    if (urutan === 1) {
      await prisma.product.update({
        where: { id: productId },
        data: { imageUrl: "/uploads/" + nama },
      });
    }

    revalidatePath("/admin/produk");
    revalidatePath("/produk/" + produk.slug);
    revalidatePath("/produk");
    revalidatePath("/");

    return NextResponse.json({ id: foto.id, url: foto.url, urutan: foto.urutan });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Gagal menyimpan foto";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}