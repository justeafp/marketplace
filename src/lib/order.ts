import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";

// Status Pesanan Sah
export const OrderStatus = {
  MENUNGGU_PEMBAYARAN: "MENUNGGU_PEMBAYARAN",
  DIPROSES: "DIPROSES",
  DIKEMAS: "DIKEMAS",
  DIKIRIM: "DIKIRIM",
  SELESAI: "SELESAI",
  DIBATALKAN: "DIBATALKAN",
} as const;

export type OrderStatusType = (typeof OrderStatus)[keyof typeof OrderStatus];

// Transisi status yang sah
export const VALID_TRANSITIONS: Record<string, string[]> = {
  MENUNGGU_PEMBAYARAN: ["DIPROSES", "DIBATALKAN"],
  DIPROSES: ["DIKEMAS"],
  DIKEMAS: ["DIKIRIM"],
  DIKIRIM: ["SELESAI"],
  SELESAI: [],
  DIBATALKAN: [],
};

export function isValidTransition(dari: string, ke: string): boolean {
  const allowed = VALID_TRANSITIONS[dari];
  return Boolean(allowed && allowed.includes(ke));
}

export function buatLinkWa(nomor: string, teks: string): string {
  let clean = nomor.replace(/[^0-9]/g, "");
  if (clean.startsWith("0")) {
    clean = "62" + clean.slice(1);
  } else if (clean.startsWith("62")) {
    // sudah format 62
  } else if (clean.startsWith("8")) {
    clean = "62" + clean;
  }
  return `https://wa.me/${clean}?text=${encodeURIComponent(teks)}`;
}

// Format nomor pesanan: RNS-YYMMDD-XXXX (WIB = UTC+7)
export function generateOrderNumber(): string {
  // Ambil waktu WIB saat ini
  const now = new Date();
  const utc = now.getTime() + now.getTimezoneOffset() * 60000;
  const wib = new Date(utc + 7 * 3600000);

  const yy = String(wib.getFullYear()).slice(-2);
  const mm = String(wib.getMonth() + 1).padStart(2, "0");
  const dd = String(wib.getDate()).padStart(2, "0");

  // Karakter acak tanpa 0, O, 1, I
  const chars = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
  let xxxx = "";
  for (let i = 0; i < 4; i++) {
    xxxx += chars.charAt(Math.floor(Math.random() * chars.length));
  }

  return `RNS-${yy}${mm}${dd}-${xxxx}`;
}

export async function ubahStatusPesanan(
  tx: Prisma.TransactionClient,
  id: string,
  dari: string,
  ke: string,
  opsi?: { olehId?: string | null; catatan?: string | null }
): Promise<boolean> {
  if (!isValidTransition(dari, ke)) {
    return false;
  }

  // Update bersyarat: pastikan status saat ini persis 'dari'
  const res = await tx.order.updateMany({
    where: { id, status: dari },
    data: { status: ke },
  });

  if (res.count !== 1) {
    return false;
  }

  // Catat riwayat status
  await tx.orderStatusHistory.create({
    data: {
      orderId: id,
      status: ke,
      actorId: opsi?.olehId ?? null,
      notes: opsi?.catatan ? opsi.catatan.slice(0, 200) : null,
    },
  });

  return true;
}

/**
 * Batalkan pesanan dalam 1 transaksi:
 * Kembalikan stok item pesanan dan kuota voucher
 */
export async function batalkanPesanan(
  id: string,
  opsi?: { olehId?: string | null; catatan?: string | null }
): Promise<boolean> {
  return await prisma.$transaction(async (tx) => {
    const success = await ubahStatusPesanan(
      tx,
      id,
      OrderStatus.MENUNGGU_PEMBAYARAN,
      OrderStatus.DIBATALKAN,
      opsi
    );

    if (!success) {
      return false;
    }

    // Ambil item pesanan dan voucher yang dipakai
    const order = await tx.order.findUnique({
      where: { id },
      include: {
        items: true,
        voucherUsages: true,
      },
    });

    if (!order) return false;

    // Kembalikan stok tiap item varian; paket memakai snapshot isi pesanan
    for (const item of order.items) {
      if (item.variantId) {
        await tx.productVariant.update({
          where: { id: item.variantId },
          data: { stock: { increment: item.quantity } },
        });
        continue;
      }

      if (item.bundleId && item.bundleItemsSnapshot) {
        try {
          const isiPaket = JSON.parse(item.bundleItemsSnapshot) as {
            variantId?: string | null;
            perPaket?: number;
          }[];

          for (const isi of isiPaket) {
            if (!isi.variantId) continue;
            const perPaket = Math.max(1, isi.perPaket || 1);
            await tx.productVariant.update({
              where: { id: isi.variantId },
              data: { stock: { increment: perPaket * item.quantity } },
            });
          }
        } catch {
          // Snapshot rusak: jangan gagalkan pembatalan, tetap ubah status pesanan
        }
      }
    }

    // Kembalikan kuota voucher jika ada
    for (const usage of order.voucherUsages) {
      await tx.voucher.update({
        where: { id: usage.voucherId },
        data: { quota: { increment: 1 } },
      });
      // Hapus voucher usage terkait pesanan yang dibatalkan
      await tx.voucherUsage.delete({
        where: { id: usage.id },
      });
    }

    return true;
  });
}

/**
 * Menerima pembayaran oleh admin
 */
export async function terimaPembayaran(
  id: string,
  adminId: string
): Promise<boolean> {
  return await prisma.$transaction(async (tx) => {
    return await ubahStatusPesanan(
      tx,
      id,
      OrderStatus.MENUNGGU_PEMBAYARAN,
      OrderStatus.DIPROSES,
      {
        olehId: adminId,
        catatan: "Pembayaran QRIS dikonfirmasi oleh admin",
      }
    );
  });
}

/**
 * Bereskan pesanan kedaluwarsa otomatis:
 * Mengambil maks 100 pesanan MENUNGGU_PEMBAYARAN yang expiresAt < sekarang DAN paymentMarkedAt is null
 */
export async function bereskanKedaluwarsa(): Promise<number> {
  const now = new Date();

  const expiredOrders = await prisma.order.findMany({
    where: {
      status: OrderStatus.MENUNGGU_PEMBAYARAN,
      expiresAt: { lt: now },
      paymentMarkedAt: null,
    },
    take: 100,
    select: { id: true },
  });

  let cancelledCount = 0;
  for (const o of expiredOrders) {
    const cancelled = await batalkanPesanan(o.id, {
      catatan: "Kedaluwarsa otomatis",
    });
    if (cancelled) {
      cancelledCount++;
    }
  }

  return cancelledCount;
}
