"use server";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getOrCreateCart } from "@/lib/cart";
import { hitungTotal } from "@/lib/pricing";
import { hitungKetersediaanPaket, type BundleAvailability } from "@/lib/bundle";
import { ambilPengaturan } from "@/lib/pengaturan";
import { hitungJarak } from "@/lib/ongkir";
import {
  generateOrderNumber,
  bereskanKedaluwarsa,
  OrderStatus,
  ubahStatusPesanan,
  batalkanPesanan as batalkanPesananFn,
  pulihkanDanTerima,
  buatLinkWa,
} from "@/lib/order";
import { revalidatePath } from "next/cache";
import { z } from "zod";

export async function createOrderAction(input: {
  addressId: string;
  deliverySlotId: string;
  deliveryDate?: string;
  voucherCode?: string;
}) {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, message: "Silakan masuk terlebih dahulu." };
  }
  const userId = session.user.id;

  // 1. Bersihkan pesanan menggantung yang kedaluwarsa agar stok kembali
  await bereskanKedaluwarsa();

  // 2. Ambil keranjang user
  const cart = await getOrCreateCart();
  if (cart.items.length === 0) {
    return { success: false, message: "Keranjang belanja Anda kosong." };
  }

  // 3. Ambil alamat pengiriman
  const address = await prisma.address.findUnique({
    where: { id: input.addressId, userId },
  });
  if (!address) {
    return { success: false, message: "Alamat pengiriman tidak ditemukan." };
  }

  // 4. Validasi koordinat alamat wajib ada
  if (address.latitude === null || address.longitude === null) {
    return {
      success: false,
      message:
        "Alamat ini belum memiliki titik lokasi. Buka daftar alamat dan klik 'Tentukan titik' untuk menambahkan koordinat.",
    };
  }

  // 5. Ambil pengaturan toko dan hitung ongkir server-side
  const settings = await ambilPengaturan();

  if (settings.tokoLat === null || settings.tokoLng === null) {
    return {
      success: false,
      message:
        "Ongkir belum bisa dihitung. Hubungi admin untuk mengatur titik toko.",
    };
  }

  const hasilJarak = hitungJarak(
    { lat: settings.tokoLat, lng: settings.tokoLng },
    { lat: address.latitude, lng: address.longitude },
    settings.roadFactor,
    settings.ratePerKm
  );

  if (hasilJarak.km > settings.maxDistanceKm) {
    return {
      success: false,
      message: `Alamat Anda berada di luar jangkauan pengiriman (${hasilJarak.km} km, maks ${settings.maxDistanceKm} km). Pilih alamat lain atau hubungi admin.`,
    };
  }

  // 6. Hitung ulang total belanja secara server-side
  const itemsForPricing = cart.items.map((it) => {
    let price = 0;
    if (it.variant) {
      const base = it.variant.price;
      const promo = it.variant.product.isPromo ? it.variant.product.promoPercent : 0;
      price = promo > 0 ? Math.round(base * (1 - promo / 100)) : base;
    } else if (it.bundle) {
      price = it.bundle.price;
    }
    return { price, quantity: it.quantity };
  });

  // Validasi voucher jika ada
  let voucherData = null;
  if (input.voucherCode) {
    const v = await prisma.voucher.findUnique({
      where: { code: input.voucherCode.trim().toUpperCase() },
    });
    const now = new Date();
    if (
      v &&
      v.isActive &&
      now >= v.startsAt &&
      now <= v.expiresAt &&
      v.quota > 0
    ) {
      const usageCount = await prisma.voucherUsage.count({
        where: { voucherId: v.id, userId },
      });
      if (usageCount < v.maxPerUser) {
        voucherData = v;
      }
    }
  }

  const pricing = hitungTotal({
    items: itemsForPricing,
    shipping: {
      baseFee: hasilJarak.ongkir,
      minSpend: settings.minSpend,
      freeShippingMin: settings.freeShippingMin,
      tokoSiap: settings.tokoLat !== null && settings.tokoLng !== null,
      alamatBertitik: true,
      dalamJangkauan: hasilJarak.km <= settings.maxDistanceKm,
    },
    voucher: voucherData,
  });

  if (pricing.reason) {
    return { success: false, code: pricing.reason.code, message: pricing.reason.message };
  }

  if (!pricing.isEligibleForOrder) {
    return {
      success: false,
      code: "MIN_BELANJA",
      message: `Minimal belanja adalah Rp${settings.minSpend.toLocaleString("id-ID")}. Kurang Rp${pricing.minSpendShortfall.toLocaleString("id-ID")}.`,
    };
  }

  // Durasi kedaluwarsa pesanan
  const batasMenit = parseInt(process.env.BATAS_BAYAR_MENIT || "60", 10) || 60;
  const expiresAt = new Date(Date.now() + batasMenit * 60 * 1000);

  // Label jadwal kirim
  const slotLabels: Record<string, string> = {
    pagi: "06:00 - 09:00 WIB",
    siang: "10:00 - 13:00 WIB",
    sore: "15:00 - 18:00 WIB",
  };
  const slotTime = slotLabels[input.deliverySlotId] || "06:00 - 09:00 WIB";

  // Parse tanggal kirim jika ada
  let deliveryDate: Date | null = null;
  if (input.deliveryDate) {
    const parsed = new Date(input.deliveryDate + "T00:00:00+07:00");
    if (!isNaN(parsed.getTime())) {
      deliveryDate = parsed;
    }
  }

  // 6b. Ketersediaan paket dihitung server-side (stok dari isi, bukan stok paket)
  const bundleAvailMap = new Map<string, BundleAvailability | null>();
  for (const it of cart.items) {
    if (it.variantId && it.variant?.product && !it.variant.product.active) {
      return { success: false, message: `${it.variant.product.name} sudah tidak dijual.` };
    }
    if (it.bundleId && !bundleAvailMap.has(it.bundleId)) {
      bundleAvailMap.set(it.bundleId, await hitungKetersediaanPaket(it.bundleId));
    }
  }
  // 7. Eksekusi transaksi pembuatan pesanan & pengurangan stok
  try {
    const newOrder = await prisma.$transaction(async (tx) => {
      // a. Kurangi stok tiap item varian & isi paket secara bersyarat
      for (const it of cart.items) {
        if (it.variantId && it.variant) {
          const updateRes = await tx.productVariant.updateMany({
            where: {
              id: it.variantId,
              stock: { gte: it.quantity },
            },
            data: {
              stock: { decrement: it.quantity },
            },
          });

          if (updateRes.count === 0) {
            const currentVariant = await tx.productVariant.findUnique({
              where: { id: it.variantId },
              include: { product: true },
            });
            const nama = currentVariant?.product?.name || "Produk";
            const sisa = currentVariant?.stock ?? 0;
            throw new Error(`Stok ${nama} tinggal ${sisa}.`);
          }
        } else if (it.bundleId && it.bundle) {
          const avail = bundleAvailMap.get(it.bundleId) ?? null;
          if (!avail || !avail.isAvailable || avail.stock < it.quantity) {
            throw new Error(`Stok bahan ${it.bundle.name} tinggal ${avail?.stock ?? 0}.`);
          }

          for (const isi of avail.items) {
            const kebutuhan = isi.quantityPerBundle * it.quantity;
            const updateRes = await tx.productVariant.updateMany({
              where: {
                id: isi.variantId,
                stock: { gte: kebutuhan },
              },
              data: {
                stock: { decrement: kebutuhan },
              },
            });

            if (updateRes.count === 0) {
              throw new Error(`Stok ${isi.productName} tinggal ${isi.variantStock}.`);
            }
          }
        }
      }

      // b. Generate nomor pesanan unik
      let orderNumber = generateOrderNumber();
      let isUnique = false;
      let attempts = 0;
      while (!isUnique && attempts < 10) {
        const existing = await tx.order.findUnique({
          where: { orderNumber },
          select: { id: true },
        });
        if (!existing) {
          isUnique = true;
        } else {
          orderNumber = generateOrderNumber();
          attempts++;
        }
      }

      // c. Simpan Order — ongkir dihitung server, client tidak mengirim jarak/ongkir
      const order = await tx.order.create({
        data: {
          orderNumber,
          userId,
          status: OrderStatus.MENUNGGU_PEMBAYARAN,
          subtotal: pricing.subtotal,
          discountAmount: pricing.discount,
          shippingFee: pricing.shippingFee,
          total: pricing.total,

          recipientName: address.recipient,
          phoneNumber: address.phoneNumber,
          streetAddress: address.street,
          district: address.district,
          city: address.city,
          postalCode: address.postalCode,
          benchmark: address.benchmark,
          latitude: address.latitude,
          longitude: address.longitude,
          distanceKm: hasilJarak.km,
          ratePerKm: settings.ratePerKm,

          deliverySlotId: input.deliverySlotId,
          deliverySlotTime: slotTime,
          deliveryDate,

          voucherCode: voucherData?.code ?? null,
          expiresAt,

          // Buat item pesanan snapshot
          items: {
            create: cart.items.map((it) => {
              let productName = "Produk";
              let unitName = "satuan";
              let price = 0;

              if (it.variant) {
                productName = it.variant.product.name;
                unitName = it.variant.unit;
                const base = it.variant.price;
                const promo = it.variant.product.isPromo ? it.variant.product.promoPercent : 0;
                price = promo > 0 ? Math.round(base * (1 - promo / 100)) : base;
              } else if (it.bundle) {
                productName = it.bundle.name;
                unitName = "Paket";
                price = it.bundle.price;
              }

              const isiSnapshot = it.bundleId
                ? (bundleAvailMap.get(it.bundleId)?.items ?? []).map((isi) => ({
                    variantId: isi.variantId,
                    nama: isi.productName,
                    satuan: isi.unitName,
                    perPaket: isi.quantityPerBundle,
                  }))
                : [];
              const bundleItemsSnapshot = isiSnapshot.length > 0
                ? JSON.stringify(isiSnapshot)
                : null;

              return {
                variantId: it.variantId,
                bundleId: it.bundleId,
                productName,
                unitName,
                price,
                quantity: it.quantity,
                notes: it.notes,
                bundleItemsSnapshot,
              };
            }),
          },

          // Catat riwayat status pertama
          statusHistory: {
            create: {
              status: OrderStatus.MENUNGGU_PEMBAYARAN,
              actorId: userId,
              notes: "Pesanan dibuat oleh pelanggan",
            },
          },
        },
      });

      // d. Catat penggunaan voucher dan kurangi kuota
      if (voucherData) {
        await tx.voucher.update({
          where: { id: voucherData.id },
          data: { quota: { decrement: 1 } },
        });

        await tx.voucherUsage.create({
          data: {
            voucherId: voucherData.id,
            userId,
            orderId: order.id,
          },
        });
      }

      // e. Kosongkan keranjang belanja
      await tx.cartItem.deleteMany({
        where: { cartId: cart.id },
      });

      return order;
    });

    revalidatePath("/keranjang");
    revalidatePath("/pesanan");
    return { success: true, orderId: newOrder.id };
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : "Terjadi kesalahan saat membuat pesanan.";
    return { success: false, message: errorMsg };
  }
}

/**
 * Pelanggan menandai sudah bayar / mengirim bukti pembayaran
 */
export async function tandaiSudahBayarAction(orderId: string) {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, message: "Silakan masuk terlebih dahulu." };
  }

  const order = await prisma.order.findFirst({
    where: { id: orderId, userId: session.user.id },
  });

  if (!order) {
    return { success: false, message: "Pesanan tidak ditemukan." };
  }

  if (order.status !== OrderStatus.MENUNGGU_PEMBAYARAN) {
    return { success: false, message: "Pesanan tidak dalam status menunggu pembayaran." };
  }

  // Idempoten: isi paymentMarkedAt jika belum ada
  if (!order.paymentMarkedAt) {
    await prisma.order.update({
      where: { id: orderId },
      data: { paymentMarkedAt: new Date() },
    });
  }

  revalidatePath(`/pesanan/${orderId}`);
  revalidatePath("/admin/pesanan");
  return { success: true };
}

/**
 * Pelanggan membatalkan pesanan sendiri (hanya jika MENUNGGU_PEMBAYARAN dan belum ditandai)
 */
const batalkanSchema = z.object({
  alasan: z.string().max(200).optional(),
});

export async function batalkanOlehPelangganAction(
  orderId: string,
  alasan?: string
): Promise<{ success: boolean; message?: string }> {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, message: "Silakan masuk terlebih dahulu." };
  }

  const parsed = batalkanSchema.safeParse({ alasan });
  if (!parsed.success) {
    return { success: false, message: "Alasan tidak valid." };
  }

  const order = await prisma.order.findFirst({
    where: { id: orderId, userId: session.user.id },
  });

  if (!order) {
    return { success: false, message: "Pesanan tidak ditemukan." };
  }

  if (order.status !== OrderStatus.MENUNGGU_PEMBAYARAN) {
    return { success: false, message: "Status pesanan sudah berubah. Muat ulang halaman." };
  }

  if (order.paymentMarkedAt) {
    return { success: false, message: "Pembayaran sudah ditandai. Hubungi admin." };
  }

  const catatan = alasan?.trim()
    ? `Dibatalkan pelanggan: ${alasan.trim().slice(0, 190)}`
    : "Dibatalkan oleh pelanggan";

  const berhasil = await batalkanPesananFn(orderId, {
    olehId: session.user.id,
    catatan,
  });

  if (!berhasil) {
    return { success: false, message: "Status pesanan sudah berubah. Muat ulang halaman." };
  }

  revalidatePath(`/pesanan/${orderId}`);
  revalidatePath("/pesanan");
  return { success: true };
}

const updateOrderStatusAdminSchema = z.object({
  orderId: z.string().min(1, "ID pesanan wajib diisi"),
  dariStatus: z.string().min(1, "Status awal wajib diisi"),
  keStatus: z.string().min(1, "Status tujuan wajib diisi"),
  catatan: z.string().max(200, "Catatan maksimal 200 karakter").optional(),
});

const pulihkanPesananAdminSchema = z.object({
  orderId: z.string().min(1, "ID pesanan wajib diisi"),
});

/**
 * Aksi Admin: Mengubah status pesanan
 */
export async function updateOrderStatusAdminAction(input: {
  orderId: string;
  dariStatus: string;
  keStatus: string;
  catatan?: string;
}) {
  const parsed = updateOrderStatusAdminSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      message: parsed.error.issues[0]?.message || "Input tidak valid.",
    };
  }

  const session = await auth();
  const userId = session?.user?.id;
  if (!session?.user || !userId || session.user.role !== "ADMIN") {
    return { success: false, message: "Akses ditolak. Hanya untuk administrator." };
  }

  if (input.keStatus === OrderStatus.DIBATALKAN) {
    if (!input.catatan?.trim()) {
      return { success: false, message: "Alasan pembatalan pesanan wajib diisi." };
    }
    const cancelled = await batalkanPesananFn(input.orderId, {
      olehId: session.user.id,
      catatan: input.catatan.trim().slice(0, 200),
    });
    if (!cancelled) {
      return { success: false, message: "Status pesanan sudah berubah. Muat ulang halaman." };
    }
  } else {
    const success = await prisma.$transaction(async (tx) => {
      return await ubahStatusPesanan(
        tx,
        input.orderId,
        input.dariStatus,
        input.keStatus,
        {
          olehId: session.user.id,
          catatan: input.catatan?.trim().slice(0, 200) || null,
        }
      );
    });

    if (!success) {
      return { success: false, message: "Status pesanan sudah berubah. Muat ulang halaman." };
    }
  }

  revalidatePath(`/admin/pesanan/${input.orderId}`);
  revalidatePath("/admin/pesanan");
  revalidatePath(`/pesanan/${input.orderId}`);
  revalidatePath("/pesanan");
  return { success: true };
}

/**
 * Aksi Admin: Pulihkan pesanan yang dibatalkan otomatis dan terima pembayaran
 */
export async function pulihkanDanTerimaPesananAdminAction(input: {
  orderId: string;
}) {
  const parsed = pulihkanPesananAdminSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      message: parsed.error.issues[0]?.message || "Input tidak valid.",
    };
  }

  const session = await auth();
  const userId = session?.user?.id;
  if (!session?.user || !userId || session.user.role !== "ADMIN") {
    return { success: false, message: "Akses ditolak. Hanya untuk administrator." };
  }

  const result = await pulihkanDanTerima(input.orderId, userId);
  if (result.success) {
    revalidatePath(`/admin/pesanan/${input.orderId}`);
    revalidatePath("/admin/pesanan");
    revalidatePath(`/pesanan/${input.orderId}`);
    revalidatePath("/pesanan");
  }

  return result;
}

/**
 * Pesan Lagi: Memasukkan kembali item pesanan ke keranjang
 */
export async function reorderAction(orderId: string) {
  const session = await auth();
  if (!session?.user?.id) {
    return { success: false, message: "Silakan masuk terlebih dahulu." };
  }

  const order = await prisma.order.findFirst({
    where: { id: orderId, userId: session.user.id },
    include: { items: true },
  });

  if (!order) {
    return { success: false, message: "Pesanan tidak ditemukan." };
  }

  const cart = await getOrCreateCart();
  const skippedItems: string[] = [];
  let addedCount = 0;

  for (const item of order.items) {
    if (item.variantId) {
      const variant = await prisma.productVariant.findUnique({
        where: { id: item.variantId },
      });

      if (!variant || variant.stock <= 0) {
        skippedItems.push(item.productName);
        continue;
      }

      const existing = cart.items.find((i) => i.variantId === item.variantId);
      const newQty = existing ? existing.quantity + item.quantity : item.quantity;
      const finalQty = Math.min(newQty, variant.stock);

      if (existing) {
        await prisma.cartItem.update({
          where: { id: existing.id },
          data: { quantity: finalQty },
        });
      } else {
        await prisma.cartItem.create({
          data: {
            cartId: cart.id,
            variantId: item.variantId,
            bundleId: null,
            quantity: finalQty,
          },
        });
      }
      addedCount++;
    } else if (item.bundleId) {
      const avail = await hitungKetersediaanPaket(item.bundleId);
      if (!avail || !avail.isAvailable || avail.stock <= 0) {
        skippedItems.push(item.productName);
        continue;
      }

      const existing = cart.items.find((i) => i.bundleId === item.bundleId);
      const newQty = existing ? existing.quantity + item.quantity : item.quantity;
      const finalQty = Math.min(newQty, avail.stock);

      if (existing) {
        await prisma.cartItem.update({
          where: { id: existing.id },
          data: { quantity: finalQty },
        });
      } else {
        await prisma.cartItem.create({
          data: {
            cartId: cart.id,
            variantId: null,
            bundleId: item.bundleId,
            quantity: finalQty,
          },
        });
      }
      addedCount++;
    }
  }

  revalidatePath("/keranjang");
  return {
    success: true,
    addedCount,
    skippedItems,
  };
}

/**
 * Ekspor buatLinkWa untuk digunakan di komponen client via aksi
 */
export { buatLinkWa };
