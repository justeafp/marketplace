"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";
import { z } from "zod";

async function requireAdmin() {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== "ADMIN") {
    throw new Error("Akses ditolak.");
  }
  return session;
}

export type HasilAksiUser =
  | { success: true; id?: string }
  | { success: false; message: string };

const userSchema = z.object({
  name: z.string().min(2, "Nama minimal 2 karakter").max(80),
  email: z.string().email("Format email tidak valid").toLowerCase(),
  role: z.enum(["CUSTOMER", "SELLER", "ADMIN"]),
  password: z.string().min(6, "Sandi minimal 6 karakter").optional().or(z.literal("")),
});

export async function simpanUser(raw: unknown, id?: string): Promise<HasilAksiUser> {
  const admin = await requireAdmin();
  const parsed = userSchema.safeParse(raw);
  if (!parsed.success) {
    return { success: false, message: parsed.error.issues[0]?.message || "Data user tidak valid." };
  }
  const data = parsed.data;

  // Cek duplikasi email
  const existing = await prisma.user.findUnique({ where: { email: data.email } });
  if (existing && existing.id !== id) {
    return { success: false, message: "Email sudah digunakan oleh user lain." };
  }

  try {
    if (!id) {
      if (!data.password || data.password.length < 6) {
        return { success: false, message: "Sandi minimal 6 karakter wajib diisi untuk pengguna baru." };
      }
      const passwordHash = await bcrypt.hash(data.password, 10);
      const newUser = await prisma.user.create({
        data: {
          name: data.name.trim(),
          email: data.email.trim(),
          role: data.role,
          passwordHash,
        },
      });
      revalidatePath("/admin/users");
      revalidatePath("/admin/petani");
      return { success: true, id: newUser.id };
    }

    // Update user
    const target = await prisma.user.findUnique({ where: { id } });
    if (!target) return { success: false, message: "Pengguna tidak ditemukan." };

    // Cegah admin mencopot role admin dirinya sendiri
    if (target.id === admin.user.id && data.role !== "ADMIN") {
      return { success: false, message: "Anda tidak dapat menurunkan role akun admin Anda sendiri." };
    }

    const updateData: { name: string; email: string; role: string; passwordHash?: string } = {
      name: data.name.trim(),
      email: data.email.trim(),
      role: data.role,
    };

    if (data.password && data.password.length >= 6) {
      updateData.passwordHash = await bcrypt.hash(data.password, 10);
    }

    await prisma.user.update({
      where: { id },
      data: updateData,
    });

    revalidatePath("/admin/users");
    revalidatePath("/admin/petani");
    return { success: true, id };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Gagal menyimpan data pengguna.";
    return { success: false, message: msg };
  }
}

export async function hapusUser(id: string): Promise<HasilAksiUser> {
  const admin = await requireAdmin();
  if (id === admin.user.id) {
    return { success: false, message: "Anda tidak dapat menghapus akun admin Anda sendiri." };
  }

  const target = await prisma.user.findUnique({
    where: { id },
    include: { _count: { select: { orders: true } } },
  });
  if (!target) return { success: false, message: "Pengguna tidak ditemukan." };

  if (target._count.orders > 0) {
    return {
      success: false,
      message: "Pengguna memiliki riwayat pesanan aktif dan tidak dapat dihapus permanen.",
    };
  }

  try {
    await prisma.user.delete({ where: { id } });
    revalidatePath("/admin/users");
    revalidatePath("/admin/petani");
    return { success: true, id };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Gagal menghapus pengguna.";
    return { success: false, message: msg };
  }
}

export async function ubahRoleUser(id: string, role: "CUSTOMER" | "SELLER" | "ADMIN"): Promise<HasilAksiUser> {
  const admin = await requireAdmin();
  if (id === admin.user.id && role !== "ADMIN") {
    return { success: false, message: "Anda tidak dapat mengubah role akun admin Anda sendiri." };
  }

  try {
    await prisma.user.update({
      where: { id },
      data: { role },
    });
    revalidatePath("/admin/users");
    revalidatePath("/admin/petani");
    return { success: true, id };
  } catch {
    return { success: false, message: "Gagal memperbarui role pengguna." };
  }
}