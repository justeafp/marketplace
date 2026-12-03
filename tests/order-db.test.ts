import { describe, it, expect, vi, beforeAll, afterAll } from "vitest";
import { PrismaClient } from "@prisma/client";
import {
  terimaPembayaran,
  batalkanPesanan,
  pulihkanDanTerima,
  OrderStatus,
} from "../src/lib/order";
import { hitungKetersediaanPaket } from "../src/lib/bundle";
import { ambilPengaturan } from "../src/lib/pengaturan";

vi.mock("server-only", () => ({}));

// Fungsi aplikasi memakai singleton prisma dari @/lib/prisma (DATABASE_URL).
// Arahkan ke DATABASE_URL_TEST agar seluruh pengujian berjalan di database
// uji, bukan dev.db.
vi.mock("@/lib/prisma", async () => {
  const { PrismaClient } = await import("@prisma/client");
  return {
    prisma: new PrismaClient({
      datasources: { db: { url: process.env.DATABASE_URL_TEST } },
    }),
  };
});

const testDbUrl = process.env.DATABASE_URL_TEST;
const shouldRunDbTests = Boolean(
  testDbUrl && testDbUrl.trim() !== "" && testDbUrl !== process.env.DATABASE_URL
);

describe.runIf(shouldRunDbTests)("Integrasi Database Pesanan (DATABASE_URL_TEST)", () => {
  let prisma: PrismaClient;

  beforeAll(async () => {
    prisma = new PrismaClient({
      datasources: { db: { url: testDbUrl } },
    });
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it("terimaPembayaran dua kali hanya menghasilkan satu perubahan status", async () => {
    const user = await prisma.user.create({
      data: {
        email: `test_buyer_${Date.now()}@rensth.local`,
        name: "Test Buyer",
      },
    });

    const admin = await prisma.user.create({
      data: {
        email: `test_admin_${Date.now()}@rensth.local`,
        name: "Test Admin",
        role: "ADMIN",
      },
    });

    const order = await prisma.order.create({
      data: {
        orderNumber: `RNS-TEST-${Math.floor(1000 + Math.random() * 9000)}`,
        userId: user.id,
        status: OrderStatus.MENUNGGU_PEMBAYARAN,
        subtotal: 50000,
        total: 50000,
        recipientName: "Test",
        phoneNumber: "0812345678",
        streetAddress: "Jalan Test",
        district: "Genteng",
        city: "Surabaya",
        postalCode: "60271",
        distanceKm: 4,
        ratePerKm: 5000,
        deliverySlotId: "pagi",
        deliverySlotTime: "06:00 - 09:00 WIB",
        expiresAt: new Date(Date.now() + 3600000),
      },
    });

    const call1 = await terimaPembayaran(order.id, admin.id);
    const call2 = await terimaPembayaran(order.id, admin.id);

    expect(call1).toBe(true);
    expect(call2).toBe(false);

    const updated = await prisma.order.findUnique({ where: { id: order.id } });
    expect(updated?.status).toBe(OrderStatus.DIPROSES);
  });

  it("pembatalan pelanggan mengembalikan stok sekali dan ditolak jika status sudah berubah", async () => {
    const user = await prisma.user.create({
      data: {
        email: `test_buyer_cancel_${Date.now()}@rensth.local`,
        name: "Buyer Cancel",
      },
    });

    // Buat kategori, produk, dan varian dengan stok awal 10
    const cat = await prisma.category.create({
      data: {
        name: `Kategori ${Date.now()}`,
        slug: `kat-${Date.now()}`,
      },
    });

    const seller = await prisma.user.create({
      data: {
        email: `seller_${Date.now()}@rensth.local`,
        role: "SELLER",
        sellerProfile: {
          create: {
            farmName: "Kebun Uji",
            location: "Surabaya",
          },
        },
      },
      include: { sellerProfile: true },
    });

    const product = await prisma.product.create({
      data: {
        name: "Produk Uji",
        slug: `produk-uji-${Date.now()}`,
        description: "Uji pembatalan",
        categoryId: cat.id,
        sellerId: seller.sellerProfile!.id,
        imageUrl: "/placeholder.png",
        harvestedAt: new Date(),
        storageInfo: "Suhu ruang",
        variants: {
          create: {
            unit: "kg",
            unitWeight: 1000,
            price: 25000,
            stock: 8, // berkurang 2 karena dipesan
          },
        },
      },
      include: { variants: true },
    });

    const variant = product.variants[0];

    const order = await prisma.order.create({
      data: {
        orderNumber: `RNS-CANCEL-${Math.floor(1000 + Math.random() * 9000)}`,
        userId: user.id,
        status: OrderStatus.MENUNGGU_PEMBAYARAN,
        subtotal: 50000,
        total: 50000,
        recipientName: "Buyer",
        phoneNumber: "08123456789",
        streetAddress: "Jalan Uji",
        distanceKm: 2,
        ratePerKm: 5000,
        deliverySlotId: "siang",
        deliverySlotTime: "10:00 - 13:00 WIB",
        expiresAt: new Date(Date.now() + 3600000),
        items: {
          create: {
            variantId: variant.id,
            productName: "Produk Uji",
            unitName: "kg",
            price: 25000,
            quantity: 2,
          },
        },
      },
    });

    // Batalkan pesanan
    const cancelled = await batalkanPesanan(order.id, {
      olehId: user.id,
      catatan: "Dibatalkan pelanggan: Berubah pikiran",
    });
    expect(cancelled).toBe(true);

    // Stok varian harus kembali dari 8 jadi 10
    const varAfter = await prisma.productVariant.findUnique({
      where: { id: variant.id },
    });
    expect(varAfter?.stock).toBe(10);

    // Pembatalan kedua harus gagal (idempoten / transisi tidak valid)
    const cancelledAgain = await batalkanPesanan(order.id, {
      olehId: user.id,
      catatan: "Dibatalkan pelanggan lagi",
    });
    expect(cancelledAgain).toBe(false);

    // Stok varian tetap 10 (tidak ditambah dua kali)
    const varFinal = await prisma.productVariant.findUnique({
      where: { id: variant.id },
    });
    expect(varFinal?.stock).toBe(10);
  });

  it("ketersediaan paket = minimum floor(stok varian / isi per paket)", async () => {
    const suffix = `${Date.now()}`;
    const cat = await prisma.category.create({
      data: { name: `Kat Paket ${suffix}`, slug: `kat-paket-${suffix}` },
    });
    const seller = await prisma.user.create({
      data: {
        email: `seller_paket_${suffix}@rensth.local`,
        role: "SELLER",
        sellerProfile: { create: { farmName: "Kebun Paket", location: "Surabaya" } },
      },
      include: { sellerProfile: true },
    });
    const products = await Promise.all(
      [
        { name: "Bayam Uji", stock: 10, qty: 2 },
        { name: "Wortel Uji", stock: 9, qty: 2 },
      ].map(async (p, idx) => {
        const product = await prisma.product.create({
          data: {
            name: p.name,
            slug: `paket-bahan-${idx}-${suffix}`,
            description: "Bahan uji paket",
            categoryId: cat.id,
            sellerId: seller.sellerProfile!.id,
            imageUrl: "/placeholder.png",
            harvestedAt: new Date(),
            storageInfo: "Suhu ruang",
            variants: {
              create: { unit: "ikat", unitWeight: 200, price: 5000, stock: p.stock, isDefault: true },
            },
          },
          include: { variants: true },
        });
        return { product, qty: p.qty };
      })
    );
    const bundle = await prisma.bundle.create({
      data: {
        name: "Paket Uji Stok",
        slug: `paket-uji-stok-${suffix}`,
        description: "Uji ketersediaan paket",
        price: 18000,
        originalPrice: 22000,
        imageUrl: "/placeholder.png",
        items: {
          create: products.map((p) => ({
            productId: p.product.id,
            quantity: p.qty,
            unitLabel: `${p.qty} ikat`,
          })),
        },
      },
    });

    const avail = await hitungKetersediaanPaket(bundle.id);
    expect(avail?.bundlePrice).toBe(18000);
    expect(avail?.stock).toBe(4);
    expect(avail?.isAvailable).toBe(true);
    expect(avail?.summaryIsi).toContain("ikat");

    await prisma.productVariant.update({
      where: { id: products[0].product.variants[0].id },
      data: { stock: 1 },
    });
    const habis = await hitungKetersediaanPaket(bundle.id);
    expect(habis?.stock).toBe(0);
    expect(habis?.isAvailable).toBe(false);
  });

  it("aksi keranjang mengabaikan harga dari client dan menolak paketId tidak ada", async () => {
    const fakeCart = {
      id: "cart-paket-uji",
      guestToken: null,
      items: [] as Array<{ variantId: string | null; bundleId: string | null; quantity: number; notes: string | null; id: string }>,
    };
    vi.doMock("@/lib/cart", () => ({ getOrCreateCart: async () => fakeCart, GUEST_COOKIE_NAME: "rensth_guest_token" }));
    vi.doMock("next/headers", () => ({ cookies: async () => ({ set: () => {} }) }));
    vi.doMock("next/cache", () => ({ revalidatePath: () => {} }));
    vi.resetModules();

    const { addToCartAction } = await import("../src/app/actions/cart");

    // Mock keranjang harus merujuk baris Cart nyata agar FK cartItem terpenuhi.
    const cartAsli = await prisma.cart.create({
      data: { guestToken: `cart-paket-uji-${Date.now()}` },
    });
    fakeCart.id = cartAsli.id;

    const ditolak = await addToCartAction({ bundleId: "paket-tidak-ada", quantity: 1, price: 1 } as never);
    expect(ditolak.success).toBe(false);

    const suffix = `${Date.now()}`;
    const cat = await prisma.category.create({
      data: { name: `Kat Harga ${suffix}`, slug: `kat-harga-${suffix}` },
    });
    const seller = await prisma.user.create({
      data: {
        email: `seller_harga_${suffix}@rensth.local`,
        role: "SELLER",
        sellerProfile: { create: { farmName: "Kebun Harga", location: "Surabaya" } },
      },
      include: { sellerProfile: true },
    });
    const product = await prisma.product.create({
      data: {
        name: "Bahan Harga",
        slug: `bahan-harga-${suffix}`,
        description: "Uji harga server",
        categoryId: cat.id,
        sellerId: seller.sellerProfile!.id,
        imageUrl: "/placeholder.png",
        harvestedAt: new Date(),
        storageInfo: "Suhu ruang",
        variants: { create: { unit: "ikat", unitWeight: 200, price: 5000, stock: 10, isDefault: true } },
      },
      include: { variants: true },
    });
    const bundle = await prisma.bundle.create({
      data: {
        name: "Paket Harga Server",
        slug: `paket-harga-${suffix}`,
        description: "Harga tidak boleh dari client",
        price: 25000,
        originalPrice: 30000,
        imageUrl: "/placeholder.png",
        items: { create: { productId: product.id, quantity: 1, unitLabel: "1 ikat" } },
      },
    });

    const hasil = await addToCartAction({
      bundleId: bundle.id,
      quantity: 1,
      price: 1,
      bundlePrice: 1,
    } as never);
    expect(hasil.success).toBe(true);
    const row = await prisma.cartItem.findFirst({ where: { bundleId: bundle.id } });
    expect(row?.quantity).toBe(1);
    expect(Object.prototype.hasOwnProperty.call(row || {}, "price")).toBe(false);

    vi.doUnmock("@/lib/cart");
    vi.doUnmock("next/headers");
    vi.doUnmock("next/cache");
    vi.resetModules();
  });

  it("pesanan paket mengurangi stok semua isi dan pembatalan dua kali mengembalikan sekali", async () => {
    const suffix = `${Date.now()}`;
    const user = await prisma.user.create({ data: { email: `buyer_bundle_${suffix}@rensth.local`, name: "Buyer Bundle" } });
    const cat = await prisma.category.create({ data: { name: `Kat Order ${suffix}`, slug: `kat-order-${suffix}` } });
    const seller = await prisma.user.create({
      data: {
        email: `seller_order_${suffix}@rensth.local`,
        role: "SELLER",
        sellerProfile: { create: { farmName: "Kebun Order", location: "Surabaya" } },
      },
      include: { sellerProfile: true },
    });
    const variants: string[] = [];
    const productIds: string[] = [];
    for (const [idx, nama] of ["Bayam Order", "Wortel Order"].entries()) {
      const product = await prisma.product.create({
        data: {
          name: nama,
          slug: `bahan-order-${idx}-${suffix}`,
          description: "Bahan uji order paket",
          categoryId: cat.id,
          sellerId: seller.sellerProfile!.id,
          imageUrl: "/placeholder.png",
          harvestedAt: new Date(),
          storageInfo: "Suhu ruang",
          variants: { create: { unit: "ikat", unitWeight: 200, price: 5000, stock: 4, isDefault: true } },
        },
        include: { variants: true },
      });
      variants.push(product.variants[0].id);
      productIds.push(product.id);
    }
    const bundle = await prisma.bundle.create({
      data: {
        name: "Paket Order Uji",
        slug: `paket-order-${suffix}`,
        description: "Uji stok order paket",
        price: 18000,
        originalPrice: 22000,
        imageUrl: "/placeholder.png",
        items: {
          create: productIds.map((productId) => ({
            productId,
            quantity: 2,
            unitLabel: "2 ikat",
          })),
        },
      },
    });
    const snapshot = JSON.stringify(
      variants.map((variantId, idx) => ({
        variantId,
        nama: idx === 0 ? "Bayam Order" : "Wortel Order",
        satuan: "2 ikat",
        perPaket: 2,
      }))
    );

    const order = await prisma.order.create({
      data: {
        orderNumber: `RNS-PAKET-${suffix}`,
        userId: user.id,
        status: OrderStatus.MENUNGGU_PEMBAYARAN,
        subtotal: 18000,
        total: 18000,
        recipientName: "Buyer",
        phoneNumber: "08123456789",
        streetAddress: "Jalan Uji",
        deliverySlotId: "pagi",
        deliverySlotTime: "06:00 - 09:00 WIB",
        expiresAt: new Date(Date.now() + 3600000),
        items: {
          create: {
            bundleId: bundle.id,
            productName: "Paket Order Uji",
            unitName: "Paket",
            price: 18000,
            quantity: 1,
            bundleItemsSnapshot: snapshot,
          },
        },
      },
    });

    for (const variantId of variants) {
      const res = await prisma.productVariant.updateMany({
        where: { id: variantId, stock: { gte: 2 } },
        data: { stock: { decrement: 2 } },
      });
      expect(res.count).toBe(1);
      const v = await prisma.productVariant.findUnique({ where: { id: variantId } });
      expect(v?.stock).toBe(2);
    }

    expect(await batalkanPesanan(order.id, { olehId: user.id })).toBe(true);
    for (const variantId of variants) {
      const v = await prisma.productVariant.findUnique({ where: { id: variantId } });
      expect(v?.stock).toBe(4);
    }
    expect(await batalkanPesanan(order.id, { olehId: user.id })).toBe(false);
    for (const variantId of variants) {
      const v = await prisma.productVariant.findUnique({ where: { id: variantId } });
      expect(v?.stock).toBe(4);
    }
  });

  it("dua pembelian bersamaan pada stok isi 1 hanya satu berhasil", async () => {
    const suffix = `${Date.now()}`;
    const user = await prisma.user.create({ data: { email: `race_bundle_${suffix}@rensth.local`, name: "Race Buyer" } });
    const cat = await prisma.category.create({ data: { name: `Kat Race ${suffix}`, slug: `kat-race-${suffix}` } });
    const seller = await prisma.user.create({
      data: {
        email: `seller_race_${suffix}@rensth.local`,
        role: "SELLER",
        sellerProfile: { create: { farmName: "Kebun Race", location: "Surabaya" } },
      },
      include: { sellerProfile: true },
    });
    const product = await prisma.product.create({
      data: {
        name: "Stok Satu",
        slug: `stok-satu-${suffix}`,
        description: "Uji race condition",
        categoryId: cat.id,
        sellerId: seller.sellerProfile!.id,
        imageUrl: "/placeholder.png",
        harvestedAt: new Date(),
        storageInfo: "Suhu ruang",
        variants: { create: { unit: "ikat", unitWeight: 200, price: 5000, stock: 1, isDefault: true } },
      },
      include: { variants: true },
    });
    const variantId = product.variants[0].id;

    const beli = async (nomor: number) => {
      const update = await prisma.productVariant.updateMany({
        where: { id: variantId, stock: { gte: 1 } },
        data: { stock: { decrement: 1 } },
      });
      if (update.count === 0) return false;
      await prisma.order.create({
        data: {
          orderNumber: `RNS-RACE-${nomor}-${suffix}`,
          userId: user.id,
          status: OrderStatus.MENUNGGU_PEMBAYARAN,
          subtotal: 5000,
          total: 5000,
          recipientName: "Race",
          phoneNumber: "08123456789",
          streetAddress: "Jalan Race",
          deliverySlotId: "pagi",
          deliverySlotTime: "06:00 - 09:00 WIB",
          expiresAt: new Date(Date.now() + 3600000),
          items: {
            create: {
              variantId,
              productName: "Stok Satu",
              unitName: "ikat",
              price: 5000,
              quantity: 1,
            },
          },
        },
      });
      return true;
    };

    const hasil = await Promise.all([beli(1), beli(2)]);
    expect(hasil.filter(Boolean).length).toBe(1);
    const akhir = await prisma.productVariant.findUnique({ where: { id: variantId } });
    expect(akhir?.stock).toBe(0);
  });

  it("pengaturan toko dibuat idempoten saat dipanggil bersamaan", async () => {
    // Hapus baris agar kondisi awal sama dengan database baru (belum ada baris),
    // lalu panggil fungsi yang sama secara bersamaan seperti halaman checkout
    // (ambilPengaturan langsung + lewat ambilKetersediaanKalender).
    await prisma.storeSettings.deleteMany({ where: { id: "toko_utama" } });

    const hasil = await Promise.all([
      ambilPengaturan(),
      ambilPengaturan(),
      ambilPengaturan(),
    ]);

    for (const s of hasil) {
      expect(s.ratePerKm).toBe(5000);
      expect(s.minSpend).toBe(30000);
      expect(s.maxDaysAhead).toBe(14);
    }

    const rows = await prisma.storeSettings.findMany({ where: { id: "toko_utama" } });
    expect(rows.length).toBe(1);
  });

  describe("pulihkanDanTerima (B5)", () => {
    async function createTestFixtures(stockAmount = 10) {
      const user = await prisma.user.create({
        data: {
          email: `buyer_b5_${Date.now()}_${Math.random()}@rensth.local`,
          name: "Buyer B5",
        },
      });

      const admin = await prisma.user.create({
        data: {
          email: `admin_b5_${Date.now()}_${Math.random()}@rensth.local`,
          name: "Admin B5",
          role: "ADMIN",
        },
      });

      const cat = await prisma.category.create({
        data: {
          name: `Kategori B5 ${Date.now()}`,
          slug: `kat-b5-${Date.now()}-${Math.random()}`,
        },
      });

      const seller = await prisma.sellerProfile.create({
        data: {
          userId: admin.id,
          farmName: `Petani B5 ${Date.now()}`,
          bio: "Petani",
          location: "Bandung",
        },
      });

      const prod = await prisma.product.create({
        data: {
          name: `Produk B5 ${Date.now()}`,
          slug: `prod-b5-${Date.now()}-${Math.random()}`,
          description: "Deskripsi",
          categoryId: cat.id,
          sellerId: seller.id,
          imageUrl: "/test.jpg",
          harvestedAt: new Date(),
          storageInfo: "Suhu ruang",
        },
      });

      const variant = await prisma.productVariant.create({
        data: {
          productId: prod.id,
          unit: "ikat",
          unitWeight: 500,
          price: 10000,
          stock: stockAmount,
        },
      });

      return { user, admin, variant };
    }

    it("berhasil memulihkan bila stok cukup dan batalOtomatis true", async () => {
      const { user, admin, variant } = await createTestFixtures(5);

      const order = await prisma.order.create({
        data: {
          orderNumber: `RNS-B5-OK-${Math.floor(1000 + Math.random() * 9000)}`,
          userId: user.id,
          status: OrderStatus.DIBATALKAN,
          batalOtomatis: true,
          subtotal: 20000,
          total: 20000,
          recipientName: "Test B5",
          phoneNumber: "0812345678",
          streetAddress: "Jalan B5",
          deliverySlotId: "pagi",
          deliverySlotTime: "06:00 - 09:00",
          expiresAt: new Date(Date.now() - 3600000),
          items: {
            create: {
              variantId: variant.id,
              productName: "Bayam B5",
              unitName: "ikat",
              price: 10000,
              quantity: 2,
            },
          },
        },
      });

      const res = await pulihkanDanTerima(order.id, admin.id);
      expect(res.success).toBe(true);

      const updatedOrder = await prisma.order.findUnique({
        where: { id: order.id },
      });
      expect(updatedOrder?.status).toBe(OrderStatus.DIPROSES);

      const updatedVariant = await prisma.productVariant.findUnique({
        where: { id: variant.id },
      });
      expect(updatedVariant?.stock).toBe(3); // 5 - 2
    });

    it("gagal tanpa perubahan status bila stok kurang", async () => {
      const { user, admin, variant } = await createTestFixtures(1); // stok 1, butuh 3

      const order = await prisma.order.create({
        data: {
          orderNumber: `RNS-B5-FAIL-${Math.floor(1000 + Math.random() * 9000)}`,
          userId: user.id,
          status: OrderStatus.DIBATALKAN,
          batalOtomatis: true,
          subtotal: 30000,
          total: 30000,
          recipientName: "Test B5",
          phoneNumber: "0812345678",
          streetAddress: "Jalan B5",
          deliverySlotId: "pagi",
          deliverySlotTime: "06:00 - 09:00",
          expiresAt: new Date(Date.now() - 3600000),
          items: {
            create: {
              variantId: variant.id,
              productName: "Kangkung B5",
              unitName: "ikat",
              price: 10000,
              quantity: 3,
            },
          },
        },
      });

      const res = await pulihkanDanTerima(order.id, admin.id);
      expect(res.success).toBe(false);
      expect(res.message).toContain("Stok Kangkung B5 tinggal 1, pesanan tidak bisa dipulihkan");

      // Pastikan status tetap DIBATALKAN dan stok tetap 1
      const checkOrder = await prisma.order.findUnique({ where: { id: order.id } });
      expect(checkOrder?.status).toBe(OrderStatus.DIBATALKAN);

      const checkVariant = await prisma.productVariant.findUnique({ where: { id: variant.id } });
      expect(checkVariant?.stock).toBe(1);
    });

    it("ditolak bila dibatalkan manual (batalOtomatis false)", async () => {
      const { user, admin, variant } = await createTestFixtures(10);

      const order = await prisma.order.create({
        data: {
          orderNumber: `RNS-B5-MANUAL-${Math.floor(1000 + Math.random() * 9000)}`,
          userId: user.id,
          status: OrderStatus.DIBATALKAN,
          batalOtomatis: false, // Dibatalkan manual
          subtotal: 10000,
          total: 10000,
          recipientName: "Test B5",
          phoneNumber: "0812345678",
          streetAddress: "Jalan B5",
          deliverySlotId: "pagi",
          deliverySlotTime: "06:00 - 09:00",
          expiresAt: new Date(Date.now() - 3600000),
          items: {
            create: {
              variantId: variant.id,
              productName: "Sawi B5",
              unitName: "ikat",
              price: 10000,
              quantity: 1,
            },
          },
        },
      });

      const res = await pulihkanDanTerima(order.id, admin.id);
      expect(res.success).toBe(false);
      expect(res.message).toBe("Pesanan ini tidak dapat dipulihkan.");
    });

    it("dua kali panggil bersamaan hanya sekali berhasil", async () => {
      const { user, admin, variant } = await createTestFixtures(5);

      const order = await prisma.order.create({
        data: {
          orderNumber: `RNS-B5-RACE-${Math.floor(1000 + Math.random() * 9000)}`,
          userId: user.id,
          status: OrderStatus.DIBATALKAN,
          batalOtomatis: true,
          subtotal: 10000,
          total: 10000,
          recipientName: "Test B5",
          phoneNumber: "0812345678",
          streetAddress: "Jalan B5",
          deliverySlotId: "pagi",
          deliverySlotTime: "06:00 - 09:00",
          expiresAt: new Date(Date.now() - 3600000),
          items: {
            create: {
              variantId: variant.id,
              productName: "Wortel B5",
              unitName: "ikat",
              price: 10000,
              quantity: 1,
            },
          },
        },
      });

      const [res1, res2] = await Promise.all([
        pulihkanDanTerima(order.id, admin.id),
        pulihkanDanTerima(order.id, admin.id),
      ]);

      const successCount = [res1, res2].filter((r) => r.success).length;
      expect(successCount).toBe(1);

      const checkVariant = await prisma.productVariant.findUnique({ where: { id: variant.id } });
      expect(checkVariant?.stock).toBe(4); // Hanya terkurangi 1 kali
    });
  });
});
