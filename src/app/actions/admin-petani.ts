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

export type HasilAksiPetani =
  | { success: true; id?: string }
  | { success: false; message: string };

const petaniSchema = z.object({
  userId: z.string().min(1),
  farmName: z.string().min(2).max(120),
  location: z.string().min(2).max(120),
  bio: z.string().max(1000).optional().nullable(),
});

export async function simpanPetani(raw: unknown, id?: string): Promise<HasilAksiPetani> {
  await requireAdmin();
  const parsed = petaniSchema.safeParse(raw);
  if (!parsed.success) {
    return { success: false, message: parsed.error.issues[0]?.message || "Data petani tidak valid." };
  }
  const data = parsed.data;

  if (!id) {
    // Create: harus user SELLER yang belum punya profile
    const user = await prisma.user.findUnique({
      where: { id: data.userId },
      include: { sellerProfile: true },
    });
    if (!user) return { success: false, message: "Pakai akun SELLER yang terdaftar." };
    if (user.sellerProfile) return { success: false, message: "Akun sudah punya profil petani." };

    const profile = await prisma.sellerProfile.create({
      data: {
        userId: data.userId,
        farmName: data.farmName,
        location: data.location,
        bio: data.bio ?? null,
        active: true,
      },
    });
    revalidatePath("/admin/petani");
    return { success: true, id: profile.id };
  }

  const profile = await prisma.sellerProfile.findUnique({ where: { id } });
  if (!profile) return { success: false, message: "Profil petani tidak ditemukan." };

  await prisma.sellerProfile.update({
    where: { id },
    data: {
      farmName: data.farmName,
      location: data.location,
      bio: data.bio ?? null,
    },
  });
  revalidatePath("/admin/petani");
  return { success: true, id };
}

export async function setAktifPetani(profileId: string, aktif: boolean): Promise<HasilAksiPetani> {
  await requireAdmin();
  await prisma.sellerProfile.update({
    where: { id: profileId },
    data: { active: aktif },
  });
  revalidatePath("/admin/petani");
  revalidatePath("/admin/produk");
  revalidatePath("/");
  return { success: true, id: profileId };
}
