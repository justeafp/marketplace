"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { z } from "zod";

const addressSchema = z.object({
  recipient: z.string().min(2, "Nama penerima minimal 2 karakter").max(60),
  phoneNumber: z.string().min(8, "Nomor telepon minimal 8 digit").max(20),
  street: z.string().min(5, "Alamat lengkap jalan/nomor wajib diisi"),
  subdistrict: z.string().optional(),
  district: z.string().optional(),
  city: z.string().optional(),
  postalCode: z.string().optional(),
  benchmark: z.string().max(140, "Patokan maksimal 140 karakter").optional(),
  latitude: z.number().min(-90).max(90, "Titik peta lokasi wajib ditentukan"),
  longitude: z.number().min(-180).max(180, "Titik peta lokasi wajib ditentukan"),
  isDefault: z.boolean().optional(),
});

export async function addAddressAction(raw: {
  recipient: string;
  phoneNumber: string;
  street: string;
  subdistrict?: string;
  district?: string;
  city?: string;
  postalCode?: string;
  benchmark?: string;
  latitude?: number | null;
  longitude?: number | null;
  isDefault?: boolean;
}) {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, message: "Silakan masuk terlebih dahulu." };
  }

  const userId = session.user.id;

  if (raw.latitude === null || raw.latitude === undefined || raw.longitude === null || raw.longitude === undefined) {
    return { success: false, message: "Titik lokasi pada peta wajib ditentukan." };
  }

  const parsed = addressSchema.safeParse(raw);
  if (!parsed.success) {
    return { success: false, message: parsed.error.issues[0]?.message || "Data alamat tidak valid" };
  }

  const data = parsed.data;

  if (data.isDefault) {
    await prisma.address.updateMany({
      where: { userId },
      data: { isDefault: false },
    });
  }

  const existingCount = await prisma.address.count({ where: { userId } });
  const isDefault = data.isDefault || existingCount === 0;

  const created = await prisma.address.create({
    data: {
      userId,
      recipient: data.recipient.trim(),
      phoneNumber: data.phoneNumber.trim(),
      street: data.street.trim(),
      subdistrict: data.subdistrict?.trim() || null,
      district: data.district?.trim() || null,
      city: data.city?.trim() || "Surabaya",
      postalCode: data.postalCode?.trim() || null,
      benchmark: data.benchmark?.trim() || null,
      latitude: data.latitude,
      longitude: data.longitude,
      isDefault,
    },
  });

  revalidatePath("/checkout");
  revalidatePath("/akun/alamat");
  return { success: true, address: created };
}

export async function updateAddressAction(
  id: string,
  raw: {
    recipient: string;
    phoneNumber: string;
    street: string;
    subdistrict?: string;
    district?: string;
    city?: string;
    postalCode?: string;
    benchmark?: string;
    latitude?: number | null;
    longitude?: number | null;
    isDefault?: boolean;
  }
) {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, message: "Silakan masuk terlebih dahulu." };
  }
  const userId = session.user.id;

  if (raw.latitude === null || raw.latitude === undefined || raw.longitude === null || raw.longitude === undefined) {
    return { success: false, message: "Titik lokasi pada peta wajib ditentukan." };
  }

  const parsed = addressSchema.safeParse(raw);
  if (!parsed.success) {
    return { success: false, message: parsed.error.issues[0]?.message || "Data alamat tidak valid" };
  }
  const data = parsed.data;

  if (data.isDefault) {
    await prisma.address.updateMany({
      where: { userId },
      data: { isDefault: false },
    });
  }

  const updated = await prisma.address.update({
    where: { id, userId },
    data: {
      recipient: data.recipient.trim(),
      phoneNumber: data.phoneNumber.trim(),
      street: data.street.trim(),
      subdistrict: data.subdistrict?.trim() || null,
      district: data.district?.trim() || null,
      city: data.city?.trim() || "Surabaya",
      postalCode: data.postalCode?.trim() || null,
      benchmark: data.benchmark?.trim() || null,
      latitude: data.latitude,
      longitude: data.longitude,
      isDefault: data.isDefault ?? false,
    },
  });

  revalidatePath("/checkout");
  revalidatePath("/akun/alamat");
  return { success: true, address: updated };
}

export async function deleteAddressAction(id: string) {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, message: "Silakan masuk terlebih dahulu." };
  }
  const userId = session.user.id;

  await prisma.address.delete({
    where: { id, userId },
  });

  revalidatePath("/checkout");
  revalidatePath("/akun/alamat");
  return { success: true };
}

export async function setDefaultAddressAction(id: string) {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, message: "Silakan masuk terlebih dahulu." };
  }
  const userId = session.user.id;

  await prisma.address.updateMany({
    where: { userId },
    data: { isDefault: false },
  });

  await prisma.address.update({
    where: { id, userId },
    data: { isDefault: true },
  });

  revalidatePath("/checkout");
  revalidatePath("/akun/alamat");
  return { success: true };
}

export async function refreshAddressList() {
  const session = await auth();
  if (!session?.user?.id) return null;
  const userId = session.user.id;
  return prisma.address.findMany({
    where: { userId },
    orderBy: { isDefault: "desc" },
  });
}
