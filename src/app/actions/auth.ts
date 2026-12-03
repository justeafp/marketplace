"use server";

import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { signOut } from "@/lib/auth";

/**
 * Server action keluar: memanggil signOut dari konfigurasi Auth.js.
 * Jalur server memakai skipCSRFCheck sehingga bebas galat MissingCSRF,
 * lalu redirect ke "/" (sesuai redirectTo).
 */
export async function signOutAction() {
  await signOut({ redirectTo: "/" });
}

export async function registerAction(formData: {
  name: string;
  email: string;
  password: string;
}) {
  const name = formData.name.trim();
  const email = formData.email.toLowerCase().trim();
  const password = formData.password;

  if (!email || !password || password.length < 6) {
    return {
      success: false,
      message: "Email valid dan sandi minimal 6 karakter harus diisi.",
    };
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return {
      success: false,
      message: "Email ini sudah terdaftar. Silakan gunakan email lain atau masuk.",
    };
  }

  const passwordHash = await bcrypt.hash(password, 10);
  await prisma.user.create({
    data: {
      name,
      email,
      passwordHash,
      role: "CUSTOMER",
    },
  });

  return { success: true };
}
