# Dibuat otomatis, jangan diedit

## 1. Rute Aplikasi (App Router)
| URL | Tipe | Loading Skeleton |
| --- | --- | --- |
| `/` | Halaman | Ada loading.tsx |
| `/admin` | Halaman | Ada loading.tsx |
| `/admin/pengiriman` | Halaman | Ada loading.tsx |
| `/admin/pesanan` | Halaman | Ada loading.tsx |
| `/admin/pesanan/[id]` | Halaman | Ada loading.tsx |
| `/api/auth/[...nextauth]` | API Route | - |
| `/api/cron/expire-orders` | API Route | - |
| `/api/lokasi/balik` | API Route | - |
| `/api/lokasi/cari` | API Route | - |
| `/api/lokasi/ongkir` | API Route | - |
| `/api/search/suggest` | API Route | - |
| `/checkout` | Halaman | Ada loading.tsx |
| `/daftar` | Halaman | Tanpa loading.tsx |
| `/keranjang` | Halaman | Ada loading.tsx |
| `/masuk` | Halaman | Tanpa loading.tsx |
| `/paket` | Halaman | Ada loading.tsx |
| `/paket/[slug]` | Halaman | Ada loading.tsx |
| `/pesanan` | Halaman | Ada loading.tsx |
| `/pesanan/[id]` | Halaman | Ada loading.tsx |
| `/produk` | Halaman | Ada loading.tsx |
| `/produk/[slug]` | Halaman | Ada loading.tsx |

## 2. Model & Enum Prisma
### Model: `Address`
| Field | Tipe | Keterangan |
| --- | --- | --- |
| `id` | `String` | `@id @default(cuid())` |
| `userId` | `String` | - |
| `recipient` | `String` | - |
| `phoneNumber` | `String` | - |
| `street` | `String` | - |
| `subdistrict` | `String?` | `// Kelurahan` |
| `district` | `String?` | `// Kecamatan` |
| `city` | `String?` | `// Kota / Kabupaten` |
| `postalCode` | `String?` | - |
| `benchmark` | `String?` | `// Patokan / catatan kurir maks 140 karakter` |
| `latitude` | `Float?` | - |
| `longitude` | `Float?` | - |
| `isDefault` | `Boolean` | `@default(false)` |
| `createdAt` | `DateTime` | `@default(now())` |
| `updatedAt` | `DateTime` | `@updatedAt` |
| `user` | `User` | `@relation(fields: [userId], references: [id], onDelete: Cascade)` |

### Model: `Bundle`
| Field | Tipe | Keterangan |
| --- | --- | --- |
| `id` | `String` | `@id @default(cuid())` |
| `name` | `String` | - |
| `slug` | `String` | `@unique` |
| `description` | `String` | - |
| `price` | `Int` | `// IDR` |
| `originalPrice` | `Int` | `// IDR` |
| `imageUrl` | `String` | - |
| `isAvailable` | `Boolean` | `@default(true)` |
| `createdAt` | `DateTime` | `@default(now())` |
| `updatedAt` | `DateTime` | `@updatedAt` |
| `items` | `BundleItem[]` | - |
| `cartItems` | `CartItem[]` | - |
| `orderItems` | `OrderItem[]` | - |

### Model: `BundleItem`
| Field | Tipe | Keterangan |
| --- | --- | --- |
| `id` | `String` | `@id @default(cuid())` |
| `bundleId` | `String` | - |
| `productId` | `String` | - |
| `quantity` | `Int` | `@default(1)` |
| `unitLabel` | `String` | - |
| `bundle` | `Bundle` | `@relation(fields: [bundleId], references: [id], onDelete: Cascade)` |
| `product` | `Product` | `@relation(fields: [productId], references: [id])` |

### Model: `Cart`
| Field | Tipe | Keterangan |
| --- | --- | --- |
| `id` | `String` | `@id @default(cuid())` |
| `userId` | `String?` | `// null jika tamu` |
| `guestToken` | `String?` | `@unique // token di cookie httpOnly untuk tamu` |
| `createdAt` | `DateTime` | `@default(now())` |
| `updatedAt` | `DateTime` | `@updatedAt` |
| `user` | `User?` | `@relation(fields: [userId], references: [id], onDelete: Cascade)` |
| `items` | `CartItem[]` | - |

### Model: `CartItem`
| Field | Tipe | Keterangan |
| --- | --- | --- |
| `id` | `String` | `@id @default(cuid())` |
| `cartId` | `String` | - |
| `variantId` | `String?` | `// untuk produk satuan` |
| `bundleId` | `String?` | `// untuk paket hemat` |
| `quantity` | `Int` | `@default(1)` |
| `notes` | `String?` | `// maks 140 karakter catatan belanja` |
| `createdAt` | `DateTime` | `@default(now())` |
| `updatedAt` | `DateTime` | `@updatedAt` |
| `cart` | `Cart` | `@relation(fields: [cartId], references: [id], onDelete: Cascade)` |
| `variant` | `ProductVariant?` | `@relation(fields: [variantId], references: [id], onDelete: Cascade)` |
| `bundle` | `Bundle?` | `@relation(fields: [bundleId], references: [id], onDelete: Cascade)` |

### Model: `Category`
| Field | Tipe | Keterangan |
| --- | --- | --- |
| `id` | `String` | `@id @default(cuid())` |
| `name` | `String` | - |
| `slug` | `String` | `@unique` |
| `icon` | `String?` | - |
| `description` | `String?` | - |
| `products` | `Product[]` | - |

### Model: `Order`
| Field | Tipe | Keterangan |
| --- | --- | --- |
| `id` | `String` | `@id @default(cuid())` |
| `orderNumber` | `String` | `@unique // RNS-YYMMDD-XXXX` |
| `userId` | `String` | - |
| `status` | `String` | `@default("MENUNGGU_PEMBAYARAN") // MENUNGGU_PEMBAYARAN, DIPROSES, DIKEMAS, DIKIRIM, SELESAI, DIBATALKAN` |
| `subtotal` | `Int` | - |
| `discountAmount` | `Int` | `@default(0)` |
| `shippingFee` | `Int` | `@default(0)` |
| `total` | `Int` | - |
| `recipientName` | `String` | - |
| `phoneNumber` | `String` | - |
| `streetAddress` | `String` | - |
| `district` | `String?` | - |
| `city` | `String?` | - |
| `postalCode` | `String?` | - |
| `benchmark` | `String?` | - |
| `latitude` | `Float?` | - |
| `longitude` | `Float?` | - |
| `distanceKm` | `Int?` | `// Snapshot jarak dalam km (dibulatkan ke atas)` |
| `ratePerKm` | `Int?` | `// Snapshot tarif per km (misal 5000)` |
| `deliverySlotId` | `String` | `// pagi, siang, sore` |
| `deliverySlotTime` | `String` | - |
| `deliveryDate` | `DateTime?` | - |
| `voucherCode` | `String?` | - |
| `expiresAt` | `DateTime` | - |
| `paymentMarkedAt` | `DateTime?` | - |
| `createdAt` | `DateTime` | `@default(now())` |
| `updatedAt` | `DateTime` | `@updatedAt` |
| `user` | `User` | `@relation(fields: [userId], references: [id], onDelete: Cascade)` |
| `items` | `OrderItem[]` | - |
| `statusHistory` | `OrderStatusHistory[]` | - |
| `voucherUsages` | `VoucherUsage[]` | - |

### Model: `OrderItem`
| Field | Tipe | Keterangan |
| --- | --- | --- |
| `id` | `String` | `@id @default(cuid())` |
| `orderId` | `String` | - |
| `variantId` | `String?` | - |
| `bundleId` | `String?` | - |
| `productName` | `String` | - |
| `unitName` | `String` | `// e.g. "ikat", "500 gr", "Paket Hemat"` |
| `price` | `Int` | `// harga final satuan saat dipesan` |
| `quantity` | `Int` | - |
| `notes` | `String?` | `// catatan pelanggan` |

### Model: `OrderStatusHistory`
| Field | Tipe | Keterangan |
| --- | --- | --- |
| `id` | `String` | `@id @default(cuid())` |
| `orderId` | `String` | - |
| `status` | `String` | - |
| `actorId` | `String?` | `// userId admin atau pelanggan, null jika sistem otomatis` |
| `notes` | `String?` | `// maks 200 karakter` |
| `createdAt` | `DateTime` | `@default(now())` |
| `order` | `Order` | `@relation(fields: [orderId], references: [id], onDelete: Cascade)` |

### Model: `Product`
| Field | Tipe | Keterangan |
| --- | --- | --- |
| `id` | `String` | `@id @default(cuid())` |
| `name` | `String` | - |
| `slug` | `String` | `@unique` |
| `description` | `String` | - |
| `categoryId` | `String` | - |
| `sellerId` | `String` | - |
| `imageUrl` | `String` | - |
| `harvestedAt` | `DateTime` | - |
| `storageInfo` | `String` | - |
| `isPromo` | `Boolean` | `@default(false)` |
| `promoPercent` | `Int` | `@default(0)` |
| `createdAt` | `DateTime` | `@default(now())` |
| `updatedAt` | `DateTime` | `@updatedAt` |
| `category` | `Category` | `@relation(fields: [categoryId], references: [id])` |
| `seller` | `SellerProfile` | `@relation(fields: [sellerId], references: [id])` |
| `variants` | `ProductVariant[]` | - |
| `reviews` | `Review[]` | - |
| `bundleItems` | `BundleItem[]` | - |

### Model: `ProductVariant`
| Field | Tipe | Keterangan |
| --- | --- | --- |
| `id` | `String` | `@id @default(cuid())` |
| `productId` | `String` | - |
| `unit` | `String` | `// "gr", "kg", "ikat", "pack"` |
| `unitWeight` | `Int` | `// in grams or unit quantity` |
| `price` | `Int` | `// IDR (original price)` |
| `stock` | `Int` | `@default(0)` |
| `isDefault` | `Boolean` | `@default(false)` |
| `product` | `Product` | `@relation(fields: [productId], references: [id], onDelete: Cascade)` |
| `cartItems` | `CartItem[]` | - |
| `orderItems` | `OrderItem[]` | - |

### Model: `Review`
| Field | Tipe | Keterangan |
| --- | --- | --- |
| `id` | `String` | `@id @default(cuid())` |
| `productId` | `String` | - |
| `userId` | `String` | - |
| `rating` | `Int` | `@default(5)` |
| `comment` | `String` | - |
| `createdAt` | `DateTime` | `@default(now())` |
| `product` | `Product` | `@relation(fields: [productId], references: [id], onDelete: Cascade)` |
| `user` | `User` | `@relation(fields: [userId], references: [id], onDelete: Cascade)` |

### Model: `SellerProfile`
| Field | Tipe | Keterangan |
| --- | --- | --- |
| `id` | `String` | `@id @default(cuid())` |
| `userId` | `String` | `@unique` |
| `farmName` | `String` | - |
| `location` | `String` | - |
| `bio` | `String?` | - |
| `verified` | `Boolean` | `@default(false)` |
| `createdAt` | `DateTime` | `@default(now())` |
| `updatedAt` | `DateTime` | `@updatedAt` |
| `user` | `User` | `@relation(fields: [userId], references: [id], onDelete: Cascade)` |
| `products` | `Product[]` | - |

### Model: `StoreSettings`
| Field | Tipe | Keterangan |
| --- | --- | --- |
| `id` | `String` | `@id @default("toko_utama")` |
| `tokoLat` | `Float?` | - |
| `tokoLng` | `Float?` | - |
| `ratePerKm` | `Int` | `@default(5000)` |
| `roadFactor` | `Float` | `@default(1.3)` |
| `maxDistanceKm` | `Int` | `@default(20)` |
| `minSpend` | `Int` | `@default(30000)` |
| `freeShippingMin` | `Int` | `@default(100000)` |
| `maxDaysAhead` | `Int` | `@default(14)` |
| `updatedAt` | `DateTime` | `@updatedAt` |

### Model: `TanggalLibur`
| Field | Tipe | Keterangan |
| --- | --- | --- |
| `id` | `String` | `@id @default(cuid())` |
| `date` | `DateTime` | `@unique` |
| `reason` | `String` | - |
| `createdAt` | `DateTime` | `@default(now())` |

### Model: `User`
| Field | Tipe | Keterangan |
| --- | --- | --- |
| `id` | `String` | `@id @default(cuid())` |
| `name` | `String?` | - |
| `email` | `String` | `@unique` |
| `passwordHash` | `String?` | - |
| `image` | `String?` | - |
| `role` | `String` | `@default("CUSTOMER") // CUSTOMER, SELLER, ADMIN` |
| `createdAt` | `DateTime` | `@default(now())` |
| `updatedAt` | `DateTime` | `@updatedAt` |
| `sellerProfile` | `SellerProfile?` | - |
| `reviews` | `Review[]` | - |
| `carts` | `Cart[]` | - |
| `addresses` | `Address[]` | - |
| `voucherUsages` | `VoucherUsage[]` | - |
| `orders` | `Order[]` | - |

### Model: `Voucher`
| Field | Tipe | Keterangan |
| --- | --- | --- |
| `id` | `String` | `@id @default(cuid())` |
| `code` | `String` | `@unique` |
| `name` | `String` | - |
| `description` | `String?` | - |
| `discountType` | `String` | `// "PERCENT" atau "FIXED"` |
| `discountValue` | `Int` | `// persen atau nominal IDR` |
| `maxDiscount` | `Int?` | `// batas maksimal diskon untuk tipe PERCENT` |
| `minSpend` | `Int` | `@default(0) // minimal belanja` |
| `quota` | `Int` | `@default(100) // sisa kuota penggunaan` |
| `maxPerUser` | `Int` | `@default(1) // batas pakai per akun user` |
| `startsAt` | `DateTime` | - |
| `expiresAt` | `DateTime` | - |
| `isActive` | `Boolean` | `@default(true)` |
| `createdAt` | `DateTime` | `@default(now())` |
| `usages` | `VoucherUsage[]` | - |

### Model: `VoucherUsage`
| Field | Tipe | Keterangan |
| --- | --- | --- |
| `id` | `String` | `@id @default(cuid())` |
| `voucherId` | `String` | - |
| `userId` | `String` | - |
| `orderId` | `String?` | `// terisi saat checkout/order` |
| `usedAt` | `DateTime` | `@default(now())` |
| `voucher` | `Voucher` | `@relation(fields: [voucherId], references: [id], onDelete: Cascade)` |
| `user` | `User` | `@relation(fields: [userId], references: [id], onDelete: Cascade)` |
| `order` | `Order?` | `@relation(fields: [orderId], references: [id], onDelete: SetNull)` |

## 3. Variabel Lingkungan (.env.example)
| Variabel | Nilai Contoh | Keterangan |
| --- | --- | --- |
| `AUTH_TRUST_HOST` | `true` | Pengaturan Host untuk preview lokal Next.js dan Auth.js |
| `AUTH_URL` | `http://localhost:3000` | - |
| `AUTH_SECRET` | `ganti_dengan_rahasia_acak_minimal_32_karakter` | - |
| `WA_ADMIN` | `6285746901737` | WhatsApp Admin untuk konfirmasi pembayaran QRIS manual (format 628xxxxxxxxxx tanpa + dan spasi) |
| `NAMA_QRIS` | `"rensth store"` | Nama penerima rekening / merchant QRIS yang muncul saat dipindai |
| `BATAS_BAYAR_MENIT` | `60` | Batas waktu pembayaran pesanan dalam menit sebelum kedaluwarsa otomatis (1 jam) |
| `CRON_SECRET` | `rahasia_cron_expire_orders_2026` | Kunci otorisasi webhook/cron job pembatalan pesanan kedaluwarsa (opsional) |
| `APP_USER_AGENT` | `"rensth-store/1.0 (kontak: admin@rensth.local)"` | Identitas User-Agent untuk Nominatim OSM API (wajib, misal: nama-toko/1.0 (kontak: email)) |
| `NOMINATIM_URL` | `"https://nominatim.openstreetmap.org"` | Nominatim OSM API URL (opsional, default: https://nominatim.openstreetmap.org) |
| `TOKO_ALAMAT` | `` | Alamat Toko Utama (rahasia, jangan di-commit) |
| `PEXELS_API_KEY` | `` | Pexels API Key untuk pencarian foto otomatis (opsional) |
| `DATABASE_URL` | `"file:./dev.db"` | Database SQLite lokal (file, bukan server database) |
| `DATABASE_URL_TEST` | `"file:./test.db"` | - |

## 4. Perintah Package.json
| Script | Perintah |
| --- | --- |
| `npm run admin:jadikan` | `tsx scripts/jadikan-admin.ts` |
| `npm run build` | `next build` |
| `npm run cek:kontras` | `node scripts/cek-kontras.mjs` |
| `npm run dev` | `next dev` |
| `npm run lint` | `eslint .` |
| `npm run peta` | `node scripts/peta.mjs` |
| `npm run start` | `next start` |
| `npm run test` | `node scripts/vitest-safe.mjs` |
| `npm run test:db` | `tsx scripts/test-db.ts` |
| `npm run typecheck` | `tsc --noEmit` |

## 5. Export per Berkas (src/lib & src/components)
| Berkas | Export |
| --- | --- |
| `src/components/admin/AdminCard.tsx` | `AdminCard`, `AdminEmpty` |
| `src/components/admin/AdminNavBanner.tsx` | - |
| `src/components/admin/AdminOrderActions.tsx` | `AdminOrderActions` |
| `src/components/admin/AdminPageHeader.tsx` | `AdminPageHeader` |
| `src/components/admin/AdminSidebar.tsx` | `AdminSidebar`, `AdminSidebarProps` |
| `src/components/admin/AdminTable.tsx` | `AdminStatusBadge`, `AdminTable` |
| `src/components/admin/CopyKoordinatButton.tsx` | `CopyKoordinatButton` |
| `src/components/auth/LoginForm.tsx` | `LoginForm` |
| `src/components/auth/RegisterForm.tsx` | `RegisterForm` |
| `src/components/cart/CartView.tsx` | `CartView` |
| `src/components/catalog/BundleCard.tsx` | `BundleCard`, `BundleCardProps` |
| `src/components/catalog/DeliverySlotPicker.tsx` | `DeliverySlotPicker` |
| `src/components/catalog/ProductCard.tsx` | `ProductCard`, `ProductCardProps` |
| `src/components/catalog/ProductFilters.tsx` | `ProductFilters` |
| `src/components/catalog/ProductVariantSelector.tsx` | `ProductVariantSelector` |
| `src/components/catalog/SearchBar.tsx` | `SearchBar` |
| `src/components/checkout/AlamatFormModal.tsx` | `AlamatFormModal` |
| `src/components/checkout/CheckoutView.tsx` | `CheckoutView` |
| `src/components/checkout/KalenderKirim.tsx` | `KalenderKirim`, `KalenderKirimProps` |
| `src/components/checkout/PetaLokasi.test.ts` | - |
| `src/components/checkout/PetaLokasi.tsx` | `default`, `tanganiEnterPencarian` |
| `src/components/layout/BottomNav.tsx` | `BottomNav` |
| `src/components/layout/Footer.tsx` | `Footer` |
| `src/components/layout/Navbar.tsx` | `Navbar` |
| `src/components/layout/NavLink.tsx` | `NavLink`, `NavLinkProps`, `isNavActive` |
| `src/components/layout/NavProgress.tsx` | `NavProgress` |
| `src/components/layout/StoreChrome.tsx` | `StoreChrome` |
| `src/components/layout/ThemeToggle.tsx` | `ThemeToggle` |
| `src/components/layout/ToasterWrapper.tsx` | `ToasterWrapper` |
| `src/components/layout/UserNav.tsx` | `UserNav` |
| `src/components/order/OrderDetailClient.tsx` | `OrderDetailClient` |
| `src/components/order/ReorderButton.tsx` | `ReorderButton` |
| `src/components/ui/AddToCartButton.tsx` | `AddToCartButton` |
| `src/components/ui/Badge.tsx` | `Badge`, `BadgeProps` |
| `src/components/ui/Button.tsx` | `Button`, `ButtonProps` |
| `src/components/ui/Card.tsx` | `Card`, `CardProps` |
| `src/components/ui/ProductImage.tsx` | `ProductImage` |
| `src/components/ui/Skeleton.tsx` | `Skeleton`, `SkeletonProps` |
| `src/lib/admin-nav.ts` | `AdminNavGroup`, `AdminNavItem`, `adminNav` |
| `src/lib/auth.ts` | - |
| `src/lib/bundle.ts` | `BundleAvailability`, `BundleItemDetail` |
| `src/lib/cart.ts` | `GUEST_COOKIE_NAME` |
| `src/lib/format.ts` | `formatIsiPaket`, `formatRupiah`, `formatWIBDate`, `getTodayWIB` |
| `src/lib/kalender.ts` | `DayAvailability`, `SlotAvailability`, `getTodayStrWIB` |
| `src/lib/nominatim.test.ts` | - |
| `src/lib/nominatim.ts` | `HasilCariAlamat`, `NominatimPlace`, `periksaCacheBalik`, `periksaCacheCari` |
| `src/lib/notify.ts` | `NotifyAction`, `NotifyOptions`, `notify` |
| `src/lib/ongkir.ts` | `Koordinat`, `hitungJarak`, `hitungOngkir`, `jarakGarisLurus`, `jarakTempuhKm` |
| `src/lib/order.ts` | `OrderStatus`, `OrderStatusType`, `VALID_TRANSITIONS`, `buatLinkWa`, `generateOrderNumber`, `isValidTransition` |
| `src/lib/pengaturan.ts` | `PengaturanTokoData` |
| `src/lib/pricing.test.ts` | - |
| `src/lib/pricing.ts` | `AlasanOngkir`, `HitungTotalInput`, `HitungTotalItem`, `HitungTotalReason`, `HitungTotalResult`, `hitungTotal` |
| `src/lib/prisma.ts` | `prisma` |
| `src/lib/rate-limit.test.ts` | - |
| `src/lib/rate-limit.ts` | `checkRateLimit` |
| `src/lib/schemas.ts` | `DELIVERY_SLOTS`, `DeliverySlot`, `ProductFilterInput`, `deliverySlotSchema`, `productFilterSchema` |
| `src/lib/utils.ts` | `cn` |
