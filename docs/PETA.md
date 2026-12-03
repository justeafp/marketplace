# Peta Proyek rensth (sekul)

## a. Ringkasan
- Tujuan: Marketplace produk segar langsung dari petani lokal dengan pesanan terjadwal dan QRIS manual.
- Stack: Next.js 16.4.6 App Router, React 19, TypeScript 5, Tailwind CSS 4, Prisma 6.4.1, Auth.js v5 beta.
- Package Manager: pnpm (lockfile `pnpm-lock.yaml`).
- Perintah: `npm run dev` (port 3000), `npm run build`, `npm start`, `npm run test`, `npm run test:db`.

## b. Status Fase
- Fase 0 & 1: Selesai (Inisialisasi Next.js, Auth dasar credentials, model data awal).
- Fase 2: Selesai (Katalog produk, keranjang belanja, checkout, hitungTotal, alamat, slot kirim, voucher).
- Fase 2.2: Selesai (Tema gelap & terang via CSS variables globals.css, perapian UI komponen bersama).
- Fase 2.4: Selesai (Umpan balik notify sonner, indikator NavProgress, template animasi, loading skeleton).
- Fase 3: Selesai (Pesanan, snapshot harga/alamat, pembayaran QRIS statis manual WhatsApp, panel admin pesanan, sweep kedaluwarsa).
- Fase 3.2: Selesai (Hapus sistem zona, alamat berpeta Leaflet OSM, ongkir per jarak haversine, kalender kirim dinamis, pembatalan mandiri).
- Fix paket: Selesai (fix paket: keranjang, checkout, pesanan, stok isi, snapshot pembatalan, kontras tombol).
- Fix pengaturan toko: Selesai (ambilPengaturan idempoten via upsert, bebas race condition, test DB pemanggilan bersamaan).
- Fix form dan batas: Selesai (PetaLokasi tanpa form bersarang, batas lokasi 20/menit tanpa hitungan cache, keluar via server action).
- B5: Selesai (Konfirmasi QRIS, dialog terima mutasi, aksi WA notif terima, minta bukti ulang, pulihkan dan terima pesanan batal otomatis).

## c. Tugas ke Berkas
| Nama Tugas | Berkas | Fungsi | Dipakai Oleh |
| --- | --- | --- | --- |
| hitungTotal | `src/lib/pricing.ts` | Kalkulasi subtotal, diskon, ongkir, dan kode alasan ongkir | `src/components/checkout/CheckoutView.tsx`, `src/app/actions/order.ts` |
| Pembuatan Pesanan | `src/app/actions/order.ts` | Aksi server transaksi buat pesanan & kurangi stok | `src/components/checkout/CheckoutView.tsx` |
| ubahStatusPesanan | `src/lib/order.ts` | Transisi status bersyarat dan pencatatan riwayat | `src/lib/order.ts`, `src/app/actions/order.ts` |
| batalkanPesanan | `src/lib/order.ts` | Batalkan pesanan, kembalikan stok & kuota voucher | `src/lib/order.ts`, `src/app/actions/order.ts` |
| batalkanOlehPelanggan | `src/app/actions/order.ts` | Pembatalan mandiri pelanggan sebelum ditandai bayar | `src/components/order/OrderDetailClient.tsx` |
| terimaPembayaran | `src/lib/order.ts` | Transisi status pesanan dari menunggu bayar ke diproses | `src/lib/order.ts`, `src/app/actions/order.ts` |
| bereskanKedaluwarsa | `src/lib/order.ts` | Batalkan otomatis pesanan lewat batas tanpa bukti | `src/app/pesanan/page.tsx`, `src/app/admin/pesanan/page.tsx`, `src/app/api/cron/expire-orders/route.ts` |
| hitungOngkir | `src/lib/ongkir.ts` | Haversine kalkulasi jarak garis lurus dan ongkos kirim | `src/app/actions/order.ts`, `src/app/api/lokasi/ongkir/route.ts` |
| nominatim | `src/lib/nominatim.ts` | Reverse & forward geocoding OSM publik berbatas | `src/app/api/lokasi/cari/route.ts`, `src/app/api/lokasi/balik/route.ts` |
| buatLinkWa | `src/lib/order.ts` | Generator URL wa.me dengan nomor dan teks ter-encode | `src/app/pesanan/[id]/page.tsx`, `src/app/admin/pesanan/[id]/page.tsx` |
| notify | `src/lib/notify.ts` | Wrapper toast sonner (sukses, galat, peringatan, info) | Komponen interaktif checkout, cart, auth, order |
| Konfigurasi Auth | `src/lib/auth.ts` | Konfigurasi NextAuth v5 credentials & session | `src/app/layout.tsx`, `src/app/actions/auth.ts` |
| Prisma Client | `src/lib/prisma.ts` | Instance tunggal PrismaClient global | Seluruh server actions, API routes, dan halaman |
| Aksi Keranjang | `src/app/actions/cart.ts` | Tambah, ubah kuantitas, catatan, dan hapus item | `src/components/ui/AddToCartButton.tsx`, `src/components/cart/CartView.tsx` |
| Ketersediaan Paket | `src/lib/bundle.ts` | Hitung harga, stok, dan isi paket dari server | `src/app/actions/cart.ts`, `src/app/actions/order.ts`, `src/app/paket/[slug]/page.tsx` |

## d. Komponen Bersama
- `src/components/layout/Navbar.tsx`: Header aplikasi, sticky solid bg-bg border-line, NavLink, ThemeToggle, UserNav.
- `src/components/layout/BottomNav.tsx`: Navigasi bawah mobile: Beranda, Katalog, Paket, Keranjang (badge), Akun (sheet dengan UserNav isMobile).
- `src/components/layout/NavLink.tsx`: Client link yang mendeteksi pathname aktif secara dinamis.
- `src/components/layout/ThemeToggle.tsx`: Tombol pengalih tema terang/gelap dengan kelas transisi tema-ganti.
- `src/components/layout/ToasterWrapper.tsx`: Wrapper client component untuk Toaster sonner.
- `src/components/layout/NavProgress.tsx`: Garis progres pemuatan halaman di bagian atas layar.
- `src/components/catalog/ProductCard.tsx`: Kartu produk rasio 1:1, status stok tinggal N, AddToCartButton.
- `src/components/checkout/PetaLokasi.tsx`: Komponen peta interaktif Leaflet OpenStreetMap dengan pin tengah.
- `src/components/checkout/KalenderKirim.tsx`: Pemilih jadwal dan slot jam pengiriman berbasis tanggal aktif toko.
- `src/components/admin/AdminNavBanner.tsx`: Peringatan di header admin jika titik koordinat toko belum ditentukan.
- `src/components/ui/AddToCartButton.tsx`: Tombol interaktif penambahan item ke keranjang belanja.
- `src/lib/bundle.ts`: Ketersediaan dan isi paket hemat dihitung dari stok varian di server.
- `src/components/ui/Button.tsx`: Tombol standar UI dengan radius 10px dan tinggi 44px di HP.
- `src/components/ui/Card.tsx`: Wadah kartu berlatar bg-surface dengan garis tepi border-line.
- `src/components/ui/Badge.tsx`: Chip penanda status dengan varian semantik.
- `src/components/ui/Skeleton.tsx`: Efek pemuatan berkedip halus berlatar bg-surface-2.

## e. Pola Proyek
- Pengambilan Data: Server Component langsung via `prisma.*`. Rute baru wajib menyediakan berkas `loading.tsx`.
- Validasi Input: Zod di server actions atau schemas (`src/lib/schemas.ts`).
- Mutasi Data: Server Actions (`src/app/actions/*`).
- Otorisasi & Peran: Cek `session?.user?.role === "ADMIN"` di Server Component & Server Action, lempar `notFound()` jika bukan admin.
- Umpan Balik Pengguna: Selalu menggunakan `notify.*`, tanpa memanggil fungsi bawaan `alert()`.
- Migrasi Database: Selalu deklarasikan model di `prisma/schema.prisma` lalu jalankan `npx prisma db push`.

## f. Desain
- Token Warna: `bg`, `surface`, `surface-2`, `line`, `fg`, `muted`, `primary`, `primary-fg`, `primary-soft`, `promo`, `promo-fg`, `promo-text`, `warning`, `warning-soft`, `danger`, `danger-soft`.
- Lokasi Token: `src/app/globals.css`. Dikelola melalui `:root` (terang) dan `.dark` (gelap).
- Utilitas Gerak: `anim-masuk` (fade & translateY 6px), `anim-pop` (scale pulse), `btn-interaktif` (active:scale-98).

## g. Data Awal (Seed)
- Kategori: 8 kategori pangan lokal di `prisma/seed.ts`.
- Petani: 10 profil petani mitra di Jawa Barat, Jawa Tengah, dan Jawa Timur di `prisma/seed.ts`.
- Pengguna Uji: `pembeli@rensth.local` (Customer) dan akun admin yang dapat disetel via `npm run admin:jadikan`.

## h. Keputusan dan Asumsi
- Pembayaran menggunakan QRIS statis manual tanpa payment gateway atau Midtrans.
- Pelanggan mengirimkan bukti transfer secara manual melalui tautan WhatsApp resmi admin.
- Gambar QRIS statis disajikan dari `public/qris.png`; jika tidak ada, sistem menampilkan placeholder ramah tanpa error.
- Transisi status pesanan hanya diperbolehkan melalui fungsi sentral `ubahStatusPesanan`.
- Titik koordinat dan alamat toko utama rahasia (server-only) dan tidak pernah dibocorkan ke client pembeli.

## i. Keterbatasan
- Tidak ada verifikasi otomatis mutasi bank; admin harus memeriksa mutasi rekening secara manual sebelum menyetujui.
- Pesanan yang telah kedaluwarsa otomatis tidak dapat dihidupkan kembali (pelanggan harus memesan ulang).
- Belum tersedia fitur pengembalian dana (refund) mandiri di sisi pelanggan setelah pesanan diproses.
- Jarak = garis lurus x faktor jalan (perkiraan); Nominatim dan tile OSM adalah layanan publik berbatas.

## j. Jebakan
- Waktu disimpan dalam UTC di database, namun harus diformat dalam WIB (Asia/Jakarta) pada tampilan UI.
- Parameter dinamis Next.js 16 (`params`, `searchParams`, `cookies()`, `headers()`) wajib di-`await`.
- Database proyek ini SQLite lokal (`prisma/dev.db`); hindari fitur spesifik engine seperti `$queryRaw` atau `mode: "insensitive"`.
- Error `EADDRINUSE` menandakan port 3000 sedang digunakan oleh instance Node.js lain di latar belakang.

Rute, model, env, dan export per file ada di docs/PETA-OTOMATIS.md. Jangan disalin ke sini.
