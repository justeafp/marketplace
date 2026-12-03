"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { z } from "zod";

function requireAdmin() {
  return auth().then((session) => {
    if (!session?.user || session.user.role !== "ADMIN") {
      throw new Error("Akses ditolak.");
    }
    return session;
  });
}

const pengaturanSchema = z.object({
  ratePerKm: z.number().int().min(1000).max(100000),
  roadFactor: z.number().min(1.0).max(2.0),
  maxDistanceKm: z.number().int().min(1).max(100),
  minSpend: z.number().int().min(0),
  freeShippingMin: z.number().int().min(0),
  maxDaysAhead: z.number().int().min(1).max(60),
});

export async function simpanPengaturanToko(raw: {
  ratePerKm: number;
  roadFactor: number;
  maxDistanceKm: number;
  minSpend: number;
  freeShippingMin: number;
  maxDaysAhead: number;
}) {
  await requireAdmin();

  const parsed = pengaturanSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      success: false,
      message: parsed.error.issues[0]?.message || "Data pengaturan tidak valid",
    };
  }

  const data = parsed.data;
  await prisma.storeSettings.upsert({
    where: { id: "toko_utama" },
    create: { id: "toko_utama", ...data },
    update: data,
  });

  revalidatePath("/admin/pengiriman");
  return { success: true };
}

const titikTokoSchema = z.object({
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});

export async function simpanTitikToko(raw: { lat: number; lng: number }) {
  await requireAdmin();

  const parsed = titikTokoSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      success: false,
      message: "Koordinat tidak valid.",
    };
  }

  await prisma.storeSettings.upsert({
    where: { id: "toko_utama" },
    create: {
      id: "toko_utama",
      tokoLat: parsed.data.lat,
      tokoLng: parsed.data.lng,
    },
    update: {
      tokoLat: parsed.data.lat,
      tokoLng: parsed.data.lng,
    },
  });

  revalidatePath("/admin/pengiriman");
  return { success: true };
}

const liburSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Format tanggal tidak valid (YYYY-MM-DD)"),
  reason: z.string().min(1, "Alasan wajib diisi").max(100),
});

export async function tambahTanggalLibur(raw: { date: string; reason: string }) {
  await requireAdmin();

  const parsed = liburSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      success: false,
      message: parsed.error.issues[0]?.message || "Data tidak valid",
    };
  }

  const tanggal = new Date(parsed.data.date + "T00:00:00+07:00");
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (tanggal < today) {
    return { success: false, message: "Tanggal libur tidak boleh di masa lampau." };
  }

  try {
    await prisma.tanggalLibur.create({
      data: {
        date: tanggal,
        reason: parsed.data.reason.trim(),
      },
    });
  } catch {
    return { success: false, message: "Tanggal ini sudah ada di daftar libur." };
  }

  revalidatePath("/admin/pengiriman");
  return { success: true };
}

export async function hapusTanggalLibur(id: string) {
  await requireAdmin();

  if (!id || typeof id !== "string") {
    return { success: false, message: "ID tidak valid." };
  }

  await prisma.tanggalLibur.delete({ where: { id } });
  revalidatePath("/admin/pengiriman");
  return { success: true };
}
