import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  // 1. Pengaturan Toko Awal (TANPA koordinat toko rahasia)
  await prisma.storeSettings.upsert({
    where: { id: "toko_utama" },
    update: {},
    create: {
      id: "toko_utama",
      ratePerKm: 5000,
      roadFactor: 1.3,
      maxDistanceKm: 20,
      minSpend: 30000,
      freeShippingMin: 100000,
      maxDaysAhead: 14,
    },
  });

  // 2. Akun Pembeli Uji
  const hashedPassword = await bcrypt.hash("password123", 10);
  const testUser = await prisma.user.upsert({
    where: { email: "pembeli@rensth.local" },
    update: { passwordHash: hashedPassword },
    create: {
      name: "Budi Santoso",
      email: "pembeli@rensth.local",
      passwordHash: hashedPassword,
      role: "CUSTOMER",
    },
  });

  // 3. Alamat Uji (Surabaya dengan koordinat dan patokan)
  const existingAddress = await prisma.address.findFirst({
    where: { userId: testUser.id },
  });
  if (!existingAddress) {
    await prisma.address.create({
      data: {
        userId: testUser.id,
        recipient: "Budi Santoso",
        phoneNumber: "081234567890",
        street: "Jl. Pemuda No. 15, Embong Kaliasin",
        district: "Genteng",
        city: "Surabaya",
        postalCode: "60271",
        benchmark: "Pagar hitam depan minimarket",
        latitude: -7.2655,
        longitude: 112.7485,
        isDefault: true,
      },
    });
  }

  // 4. Voucher Uji
  const now = new Date();
  const future = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
  const vouchers = [
    {
      code: "PANEN10",
      name: "Diskon Panen 10%",
      description: "Diskon 10% maksimal Rp15.000 dengan minimal belanja Rp50.000",
      discountType: "PERCENT",
      discountValue: 10,
      maxDiscount: 15000,
      minSpend: 50000,
      quota: 100,
      maxPerUser: 2,
      startsAt: now,
      expiresAt: future,
      isActive: true,
    },
    {
      code: "SEGAR5K",
      name: "Potongan Rp5.000",
      description: "Potongan langsung Rp5.000 tanpa syarat minimal belanja",
      discountType: "FIXED",
      discountValue: 5000,
      maxDiscount: null,
      minSpend: 0,
      quota: 50,
      maxPerUser: 1,
      startsAt: now,
      expiresAt: future,
      isActive: true,
    },
  ];

  for (const v of vouchers) {
    await prisma.voucher.upsert({
      where: { code: v.code },
      update: v,
      create: v,
    });
  }

  console.log("Seeding tahap alamat berpeta dan pengaturan toko berhasil.");
}

main()
  .catch((e) => {
    console.error("Gagal melakukan seed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
