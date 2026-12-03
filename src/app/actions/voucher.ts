"use server";

import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";

export async function validateVoucherAction(code: string, currentSubtotal: number) {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, message: "Silakan masuk untuk menggunakan voucher." };
  }

  const cleanCode = code.trim().toUpperCase();
  const voucher = await prisma.voucher.findUnique({
    where: { code: cleanCode },
  });

  if (!voucher || !voucher.isActive) {
    return { success: false, message: "Kode voucher tidak valid atau sudah kedaluwarsa." };
  }

  const now = new Date();
  if (now < voucher.startsAt || now > voucher.expiresAt) {
    return { success: false, message: "Masa berlaku voucher belum dimulai atau telah berakhir." };
  }

  if (voucher.quota <= 0) {
    return { success: false, message: "Kuota penggunaan voucher telah habis." };
  }

  if (currentSubtotal < voucher.minSpend) {
    return {
      success: false,
      message: `Minimal belanja untuk voucher ini adalah Rp${voucher.minSpend.toLocaleString("id-ID")}.`,
    };
  }

  // Cek batas pakai per user
  const usageCount = await prisma.voucherUsage.count({
    where: { voucherId: voucher.id, userId: session.user.id },
  });

  if (usageCount >= voucher.maxPerUser) {
    return {
      success: false,
      message: "Anda telah mencapai batas maksimum penggunaan voucher ini.",
    };
  }

  return {
    success: true,
    voucher: {
      id: voucher.id,
      code: voucher.code,
      name: voucher.name,
      discountType: voucher.discountType,
      discountValue: voucher.discountValue,
      maxDiscount: voucher.maxDiscount,
      minSpend: voucher.minSpend,
    },
  };
}
