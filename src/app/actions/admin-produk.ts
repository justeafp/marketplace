"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

async function requireAdmin() {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== "ADMIN") {
    throw new Error("Akses ditolak.");
  }
  return session;
}

export type HasilAksi =
  | { success: true; id?: string; slug?: string }
  | { success: false; message: string };

const formProdukSchema = z.object({
  name: z.string().min(2, "Nama minimal 2 karakter").max(120),
  slug: z.string().min(2).max(80).regex(/^[a-z0-9-]+$/, "Slug hanya huruf kecil, angka, dan strip"),
  categoryId: z.string().min(1, "Kategori wajib dipilih"),
  sellerId: z.string().min(1, "Petani wajib dipilih"),
  description: z.string().min(10, "Deskripsi minimal 10 karakter").max(1000, "Deskripsi maksimal 1000 karakter"),
  storageInfo: z.string().max(200).optional().default(""),
  kataKunciFoto: z.string().max(60, "Kata kunci foto maksimal 60 karakter").optional().default(""),
  harvestedAt: z.string().min(1, "Tanggal panen wajib diisi"),
  isPromo: z.boolean().optional().default(false),
  promoPercent: z.coerce.number().int().min(0).max(90).optional().default(0),
  variants: z
    .array(
      z.object({
        id: z.string().optional(),
        unit: z.string().min(1, "Satuan wajib diisi").max(30),
        unitWeight: z.coerce.number().int().min(1),
        price: z.coerce.number().int().min(1, "Harga harus lebih dari 0"),
        stock: z.coerce.number().int().min(0, "Stok tidak boleh negatif"),
      }),
    )
    .min(1, "Minimal 1 varian")
    .max(6, "Maksimal 6 varian"),
});

export async function simpanProduk(raw: unknown, id?: string): Promise<HasilAksi> {
  await requireAdmin();
  const parsed = formProdukSchema.safeParse(raw);
  if (!parsed.success) {
    return { success: false, message: parsed.error.issues[0]?.message || "Data produk tidak valid." };
  }
  const data = parsed.data;
  const slugDipakai = await prisma.product.findUnique({ where: { slug: data.slug } });
  if (slugDipakai && slugDipakai.id !== id) {
    return { success: false, message: "Slug sudah dipakai produk lain." };
  }
  const seller = await prisma.sellerProfile.findUnique({ where: { id: data.sellerId } });
  if (!seller || !seller.active) {
    return { success: false, message: "Petani tidak aktif atau tidak ditemukan." };
  }
  try {
    if (!id) {
      const produk = await prisma.product.create({
        data: {
          name: data.name,
          slug: data.slug,
          categoryId: data.categoryId,
          sellerId: data.sellerId,
          description: data.description,
          storageInfo: data.storageInfo,
          kataKunciFoto: data.kataKunciFoto || null,
          harvestedAt: new Date(data.harvestedAt),
          isPromo: data.isPromo,
          promoPercent: data.promoPercent,
          imageUrl: "/placeholder.png",
          active: true,
          variants: {
            create: data.variants.map((v, i) => ({
              unit: v.unit,
              unitWeight: v.unitWeight,
              price: v.price,
              stock: v.stock,
              isDefault: i === 0,
            })),
          },
        },
      });
      revalidatePath("/admin/produk");
      revalidatePath("/");
      revalidatePath("/produk");
      revalidatePath("/produk/" + data.slug);
      revalidatePath("/paket");
      return { success: true, id: produk.id, slug: produk.slug };
    }

    const lama = await prisma.product.findUnique({ where: { id }, include: { variants: true } });
    if (!lama) return { success: false, message: "Produk tidak ditemukan." };

    await prisma.$transaction(async (tx) => {
      await tx.product.update({
        where: { id },
        data: {
          name: data.name,
          slug: data.slug,
          categoryId: data.categoryId,
          sellerId: data.sellerId,
          description: data.description,
          storageInfo: data.storageInfo,
          kataKunciFoto: data.kataKunciFoto || null,
          harvestedAt: new Date(data.harvestedAt),
          isPromo: data.isPromo,
          promoPercent: data.promoPercent,
        },
      });

      // Update atau buat varian baru (stok diabaikan pada mode ubah)
      for (let i = 0; i < data.variants.length; i++) {
        const v = data.variants[i];
        if (lama.variants[i]) {
          await tx.productVariant.update({
            where: { id: lama.variants[i].id },
            data: { unit: v.unit, unitWeight: v.unitWeight, price: v.price },
          });
        } else {
          await tx.productVariant.create({
            data: {
              productId: id,
              unit: v.unit,
              unitWeight: v.unitWeight,
              price: v.price,
              stock: v.stock,
              isDefault: i === 0,
            },
          });
        }
      }
    });

    revalidatePath("/admin/produk");
    revalidatePath("/");
    revalidatePath("/produk/" + data.slug);
    revalidatePath("/produk/" + data.slug);
    revalidatePath("/paket");
    return { success: true, id, slug: data.slug };
  } catch (e) {
    console.error("[admin-produk] simpanProduk gagal", e);
    return { success: false, message: "Gagal menyimpan produk." };
  }
}

export async function setAktifProduk(produkId: string, aktif: boolean): Promise<HasilAksi> {
  await requireAdmin();
  await prisma.product.update({ where: { id: produkId }, data: { active: aktif } });
  const slug = (await prisma.product.findUnique({ where: { id: produkId }, select: { slug: true } }))?.slug;
  revalidatePath("/admin/produk");
  revalidatePath("/");
  revalidatePath("/produk");
  revalidatePath("/produk/" + (slug ?? ""));
  revalidatePath("/paket");
  return { success: true, id: produkId };
}

export async function arsipkanBanyakProduk(produkIds: string[]): Promise<HasilAksi> {
  await requireAdmin();
  if (!produkIds.length) return { success: false, message: "Tidak ada produk yang dipilih." };
  await prisma.product.updateMany({
    where: { id: { in: produkIds } },
    data: { active: false },
  });
  revalidatePath("/admin/produk");
  revalidatePath("/");
  revalidatePath("/produk");
  revalidatePath("/paket");
  return { success: true };
}

export async function aturStok(input: {
  varianId: string;
  stokDilihat: number;
  stokBaru: number;
  alasan?: string;
}): Promise<{ success: boolean; message?: string }> {
  const session = await requireAdmin();
  const parsed = z
    .object({
      varianId: z.string().min(1),
      stokDilihat: z.coerce.number().int().min(0),
      stokBaru: z.coerce.number().int().min(0),
      alasan: z.string().max(100).optional().default(""),
    })
    .safeParse(input);
  if (!parsed.success) return { success: false, message: "Data stok tidak valid." };
  const { varianId, stokDilihat, stokBaru, alasan } = parsed.data;

  const hasil = await prisma.$transaction(async (tx) => {
    const update = await tx.productVariant.updateMany({
      where: { id: varianId, stock: stokDilihat },
      data: { stock: stokBaru },
    });
    if (update.count === 0) return null;
    await tx.riwayatStok.create({
      data: {
        variantId: varianId,
        sebelum: stokDilihat,
        sesudah: stokBaru,
        alasan: (alasan || "").slice(0, 100),
        olehId: session.user.id!,
      },
    });
    return true;
  });

  if (hasil === null) {
    return { success: false, message: "Stok berubah karena ada pesanan. Muat ulang lalu coba lagi." };
  }

  revalidatePath("/admin/produk");
  revalidatePath("/");
  revalidatePath("/produk");
  revalidatePath("/paket");
  return { success: true };
}

export async function setujuiFotoAction(fotoId: string): Promise<HasilAksi> {
  await requireAdmin();
  const foto = await prisma.productPhoto.update({
    where: { id: fotoId },
    data: { perluDicek: false },
    include: { product: true },
  });

  revalidatePath("/admin/produk");
  if (foto.product) {
    revalidatePath("/admin/produk/" + foto.product.id);
    revalidatePath("/produk/" + foto.product.slug);
  }
  return { success: true };
}

export async function hapusFotoAction(fotoId: string): Promise<HasilAksi> {
  await requireAdmin();
  const foto = await prisma.productPhoto.findUnique({
    where: { id: fotoId },
    include: { product: true },
  });

  if (!foto) {
    return { success: false, message: "Foto tidak ditemukan." };
  }

  await prisma.productPhoto.delete({
    where: { id: fotoId },
  });

  // Jika yang dihapus adalah foto utama dan masih ada foto lain, angkat foto berikutnya
  if (foto.product && foto.product.imageUrl === foto.url) {
    const sisa = await prisma.productPhoto.findFirst({
      where: { productId: foto.productId },
      orderBy: { urutan: "asc" },
    });
    await prisma.product.update({
      where: { id: foto.productId },
      data: { imageUrl: sisa ? sisa.url : "/images/placeholder.svg" },
    });
  }

  revalidatePath("/admin/produk");
  if (foto.product) {
    revalidatePath("/admin/produk/" + foto.product.id);
    revalidatePath("/produk/" + foto.product.slug);
  }
  return { success: true };
}
