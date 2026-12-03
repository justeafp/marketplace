import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { formatRupiah } from "@/lib/format";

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

export function isValidTransition(
  dari: string,
  ke: string,
  opsi?: { pulihkan?: boolean }
): boolean {
  if (dari === OrderStatus.DIBATALKAN && ke === OrderStatus.DIPROSES) {
    return Boolean(opsi?.pulihkan);
  }
  const allowed = VALID_TRANSITIONS[dari];
  return Boolean(allowed && allowed.includes(ke));
}

/**
 * Normalisasi nomor telepon:
 * Buang semua karakter non-angka, lalu buang awalan '62' atau '0'.
 * Contoh: 0857, 62857, +62857 semua menghasilkan 857.
 */
export function normalisasiTelepon(telepon: string): string {
  let clean = telepon.replace(/\D/g, "");
  if (clean.startsWith("62")) {
    clean = clean.slice(2);
  } else if (clean.startsWith("0")) {
    clean = clean.slice(1);
  }
  return clean;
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

export function buatLinkWaNotifTerima(params: {
  telepon: string;
  nama: string;
  nomorPesanan: string;
  total: number;
  deliveryDate?: Date | string | null;
  deliverySlotTime: string;
}): string {
  const nominal = formatRupiah(params.total);
  let jadwalKirim = "";
  if (params.deliveryDate) {
    const d = new Date(params.deliveryDate);
    const hariTanggal = d.toLocaleDateString("id-ID", {
      timeZone: "Asia/Jakarta",
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    });
    jadwalKirim = `${hariTanggal} (${params.deliverySlotTime})`;
  } else {
    jadwalKirim = params.deliverySlotTime;
  }
  const pesan = `Halo ${params.nama}, pembayaran pesanan ${params.nomorPesanan} sebesar ${nominal} sudah kami terima. Pesananmu diproses dan dikirim ${jadwalKirim}. Terima kasih.`;
  return buatLinkWa(params.telepon, pesan);
}

export function buatLinkWaMintaBuktiUlang(params: {
  telepon: string;
  nama: string;
  nomorPesanan: string;
  total: number;
}): string {
  const nominal = formatRupiah(params.total);
  const pesan = `Halo ${params.nama}, bukti pembayaran pesanan ${params.nomorPesanan} belum bisa kami cocokkan. Mohon kirim ulang foto bukti transfer, nominalnya ${nominal}.`;
  return buatLinkWa(params.telepon, pesan);
}

export function buatLinkWaBatalOtomatis(waAdmin: string, nomorPesanan: string): string {
  const pesan = `Halo, saya sudah membayar pesanan ${nomorPesanan} tapi pesanannya dibatalkan otomatis.`;
  return buatLinkWa(waAdmin, pesan);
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
  opsi?: {
    olehId?: string | null;
    catatan?: string | null;
    pulihkan?: boolean;
    batalOtomatis?: boolean;
  }
): Promise<boolean> {
  if (!isValidTransition(dari, ke, { pulihkan: opsi?.pulihkan })) {
    return false;
  }

  // Update bersyarat: pastikan status saat ini persis 'dari'
  const whereClause: Prisma.OrderWhereInput = { id, status: dari };
  if (dari === OrderStatus.DIBATALKAN && ke === OrderStatus.DIPROSES) {
    if (!opsi?.pulihkan) return false;
    whereClause.batalOtomatis = true;
  }

  const updateData: Prisma.OrderUpdateManyMutationInput = { status: ke };
  if (opsi?.batalOtomatis) {
    updateData.batalOtomatis = true;
  }

  const res = await tx.order.updateMany({
    where: whereClause,
    data: updateData,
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
  opsi?: {
    olehId?: string | null;
    catatan?: string | null;
    batalOtomatis?: boolean;
  }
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
      batalOtomatis: true,
    });
    if (cancelled) {
      cancelledCount++;
    }
  }

  return cancelledCount;
}

/**
 * Pulihkan pesanan yang dibatalkan otomatis dan terima pembayarannya.
 * Dijalankan dalam satu transaksi:
 * 1. Ambil kembali stok tiap item (updateMany bersyarat stok >= jumlah).
 * 2. Ambil kembali kuota voucher jika ada.
 * 3. Ubah status pesanan DIBATALKAN -> DIPROSES dengan opsi pulihkan: true.
 * Hanya pesanan berstatus DIBATALKAN dan batalOtomatis === true yang bisa dipulihkan.
 */
export async function pulihkanDanTerima(
  id: string,
  adminId: string
): Promise<{ success: boolean; message?: string }> {
  try {
    return await prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({
        where: { id },
        include: { items: true },
      });

      if (!order) {
        return { success: false, message: "Pesanan tidak ditemukan." };
      }

      if (order.status !== OrderStatus.DIBATALKAN || !order.batalOtomatis) {
        return {
          success: false,
          message: "Pesanan ini tidak dapat dipulihkan.",
        };
      }

      // Ambil stok tiap item
      for (const item of order.items) {
        if (item.variantId) {
          const res = await tx.productVariant.updateMany({
            where: {
              id: item.variantId,
              stock: { gte: item.quantity },
            },
            data: {
              stock: { decrement: item.quantity },
            },
          });

          if (res.count === 0) {
            const current = await tx.productVariant.findUnique({
              where: { id: item.variantId },
              select: { stock: true },
            });
            const sisa = current?.stock ?? 0;
            throw new Error(
              `Stok ${item.productName} tinggal ${sisa}, pesanan tidak bisa dipulihkan. Hubungi pelanggan untuk pengembalian dana.`
            );
          }
        } else if (item.bundleId && item.bundleItemsSnapshot) {
          try {
            const isiPaket = JSON.parse(item.bundleItemsSnapshot) as {
              variantId?: string | null;
              nama?: string;
              perPaket?: number;
            }[];

            for (const isi of isiPaket) {
              if (!isi.variantId) continue;
              const perPaket = Math.max(1, isi.perPaket || 1);
              const butuh = perPaket * item.quantity;

              const res = await tx.productVariant.updateMany({
                where: {
                  id: isi.variantId,
                  stock: { gte: butuh },
                },
                data: {
                  stock: { decrement: butuh },
                },
              });

              if (res.count === 0) {
                const current = await tx.productVariant.findUnique({
                  where: { id: isi.variantId },
                  select: { stock: true },
                });
                const sisa = current?.stock ?? 0;
                throw new Error(
                  `Stok ${isi.nama || item.productName} tinggal ${sisa}, pesanan tidak bisa dipulihkan. Hubungi pelanggan untuk pengembalian dana.`
                );
              }
            }
          } catch (e: unknown) {
            if (e instanceof Error && e.message?.startsWith("Stok ")) {
              throw e;
            }
          }
        }
      }

      // Ambil kembali kuota voucher jika ada
      if (order.voucherCode) {
        const v = await tx.voucher.findUnique({
          where: { code: order.voucherCode },
        });
        if (v) {
          await tx.voucher.updateMany({
            where: { id: v.id, quota: { gt: 0 } },
            data: { quota: { decrement: 1 } },
          });
          await tx.voucherUsage.create({
            data: {
              orderId: order.id,
              voucherId: v.id,
              userId: order.userId,
            },
          });
        }
      }

      // Ubah status pesanan dibatalkan -> diproses dengan opsi pulihkan: true
      const success = await ubahStatusPesanan(
        tx,
        id,
        OrderStatus.DIBATALKAN,
        OrderStatus.DIPROSES,
        {
          olehId: adminId,
          catatan: "Dipulihkan admin setelah pembayaran diterima",
          pulihkan: true,
        }
      );

      if (!success) {
        return {
          success: false,
          message: "Status pesanan sudah berubah. Muat ulang halaman.",
        };
      }

      return { success: true };
    });
  } catch (error: unknown) {
    const msg = error instanceof Error ? error.message : "Gagal memulihkan pesanan.";
    return {
      success: false,
      message: msg,
    };
  }
}
