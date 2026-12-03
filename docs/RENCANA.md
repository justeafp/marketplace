# RENCANA KERJA (baca hanya bagian yang sedang dikerjakan: grep "## B3")

## Aturan
- SATU bagian per task: bagian pertama yang belum [x] di tabel Status, lalu berhenti.
  Baris bertanda LEWATI dilewati kecuali pemilik mengubahnya menjadi AKTIFKAN.
- Cari dengan grep, baca rentang baris (maks 150 baris per baca). Jangan baca ulang
  file yang baru ditulis. Edit bagian yang berubah, jangan tulis ulang file.
- Tidak ada paket baru kecuali disebut. Jangan jalankan server dev. Jangan buka browser.
- Database SQLite: tanpa raw SQL, String[], mode insensitive. Tanpa fetch di dalam
  prisma.$transaction.
- Test database hanya jalan jika DATABASE_URL_TEST terisi dan berbeda dari DATABASE_URL.
  Jangan pernah menyentuh database utama saat test.
- Verifikasi: typecheck dan lint sekali di akhir bagian. Build hanya di B7 dan bagian yang
  mengubah skema atau konfigurasi. Gagal: perbaiki galat yang disebut, maks 2 putaran,
  sisanya dilaporkan.
- Buntu atau ragu: berhenti, tulis satu kalimat masalahnya. Jangan menebak.
- Jika task terasa panjang atau jatah menipis: tulis "LANJUT DARI: Bn butir k" di bawah
  tabel Status, lalu berhenti.
- Akhir bagian: jalankan skrip peta, perbarui HANYA baris PETA.md yang terdampak, centang
  [x], laporan maksimal 4 baris.
- Warna hanya token. Teks Indonesia sehari-hari, tanpa emoji, tanpa klaim tanpa data.
- Jangan membaca .env. Alamat dan koordinat toko tidak boleh ditulis di file mana pun.

## Status
- [x] B1 Perbaikan cepat dan rapikan dokumen (kecil, boleh digabung dengan B2)
- [x] B2 Shell admin: satu sidebar
- [x] B3 UI mobile (Android/iOS) dan tampilan modern anti-slop
- [x] B4 Admin produk, petani, foto, stok
- [x] B5 Konfirmasi pembayaran QRIS
- [ ] B6 Foto produk otomatis Pexels
- [ ] B7 SEO, aksesibilitas, test, README
- [ ] B8 Audit antislop (LEWATI sampai pemilik menulis AKTIFKAN B8)

## B1 Perbaikan cepat dan rapikan dokumen
1. PetaLokasi.tsx punya <form onSubmit={handleSearch}> di dalam form AlamatFormModal.
   Ganti jadi <div>. Input: Enter -> e.preventDefault(); handleSearch(). Tombol Cari
   type="button". handleSearch(e?) diawali e?.preventDefault(). Semua <button> di file
   itu type="button". grep "<form" di src/components/checkout: tidak boleh bersarang.
2. /api/lokasi/balik dan /cari: 20 per menit per pengguna, hasil cache tidak dihitung,
   batas global 1/detik ke Nominatim TETAP. Client: panggil balik setelah peta diam
   1500 ms dan bergeser >30 m. Respons 429: satu notify.peringatan "Terlalu banyak
   pencarian. Tunggu sebentar atau isi alamat manual. Ongkir tetap dihitung dari titik
   peta." (tidak diulang 30 detik).
3. Keluar: server action signOut Auth.js (redirectTo "/"), tombol nonaktif saat proses.
   Di /masuk abaikan ?error=MissingCSRF. Lewati jika sudah begitu.
4. ambilPengaturan(): baris belum ada -> buat default tanpa koordinat toko. hitungTotal
   mengembalikan kode TOKO_BELUM_DIATUR, ALAMAT_TANPA_TITIK, DI_LUAR_JANGKAUAN.
   Pelanggan: "Ongkir belum bisa dihitung. Hubungi admin." Admin: tambah tautan
   /admin/pengiriman. Tanpa titik: "Alamat ini belum punya titik di peta." + tombol
   "Tentukan titik". Koordinat toko tidak masuk respons ke pelanggan.
5. grep "Isi paket" di src: tampilkan nama isi sebenarnya (data paket atau snapshot
   pesanan) + satuan, maks 3 nama, sisanya "+N lainnya". "1× Paket Hemat" -> "1 paket".
6. grep "Bandung|Cimahi|Lembang" di src dan prisma: alamat contoh seed -> Surabaya atau
   hapus; ganti teks lain.
7. Database proyek ini SQLite, bukan PostgreSQL atau MySQL. grep "PostgreSQL|Postgres|
   MySQL|Fase 8|docker" di AGENTS.md, README.md, ASSUMPTIONS.md, docs/PETA.md,
   .env.example. Ganti kalimat yang salah menyebut database jadi SQLite, hapus rencana
   pindah ke MySQL dan langkah Docker untuk database. .env.example: DATABASE_URL=
   "file:./dev.db", DATABASE_URL_TEST="file:./test.db". Jangan menyentuh kode.
SELESAI JIKA: tanpa form bersarang; test Vitest: Enter di kolom cari tidak memanggil
onSubmit form luar, batas ke-21 = 429, hitungTotal memberi kode alasan; grep Bandung = 0;
grep PostgreSQL/MySQL di dokumen = 0.

## B2 Shell admin (satu sidebar ala Pterodactyl)
Semua halaman admin dalam satu panel dengan satu menu. Menu admin lain dihapus.
1. src/app/admin/layout.tsx: cek ADMIN di server (bukan admin = 404). Tanpa header dan
   bottom nav toko.
2. src/lib/admin-nav.ts: satu array menu {label, href, ikon, grup}, hanya rute yang ada.
   TOKO: Ringkasan /admin, Pesanan /admin/pesanan (lencana "Perlu dicek").
   PENGATURAN: Pengiriman /admin/pengiriman. (B4 menambah KATALOG: Produk, Petani.)
3. AdminSidebar (client). Desktop >=1024px: kolom kiri tetap 240px, bg-surface,
   border-r. Atas: "rensth" + label kecil "Panel Admin". Grup berlabel kecil huruf
   besar text-muted. Item tinggi 40px: ikon (library ikon yang ada) + teks; aktif
   (NavLink, aria-current) = bg-primary-soft text-primary + garis kiri 3px primary.
   Bawah: "Lihat toko" dan "Keluar" (Keluar memakai signOutAction dari src/app/actions/auth.ts lewat <form action>, bukan signOut sisi client). Di bawah 1024px: top bar 56px (tombol menu, judul
   halaman, ThemeToggle); sidebar jadi drawer kiri (overlay, Esc dan klik luar menutup,
   fokus terjebak, scroll body terkunci).
4. Komponen bersama, satu-satunya untuk semua halaman admin: AdminPageHeader(judul,
   deskripsi?, aksi?), AdminCard, AdminTable (>=md tabel dalam wadah overflow-x-auto;
   <md daftar kartu), AdminEmpty, lencana status memakai token.
5. /admin (beranda): 4 kartu angka + tautan: Perlu dicek (menunggu bayar yang sudah
   ditandai), Menunggu bayar (belum ditandai), Pesanan hari ini (batas hari WIB),
   Perlu dikirim (diproses + dikemas). Banner warning "Titik toko belum diatur" ->
   /admin/pengiriman jika belum. loading.tsx.
6. Pindahkan /admin/pesanan dan /admin/pengiriman ke komponen bersama. Hapus tab atau
   menu admin lama dan lencana admin di header toko. Menu akun toko: SATU item
   "Panel Admin" (/admin) untuk ADMIN.
SELESAI JIKA: semua halaman admin memakai layout ini; hanya satu menu admin; non-admin
404; typecheck, lint lolos.

## B3 UI mobile (Android/iOS) dan tampilan modern anti-slop
Masalah: tata letak berantakan di HP, tombol Masuk dan Daftar tidak ada.
Langkah 0: grep penyebab (kelas hidden/sm:/md: di header dan bottom nav, lebar tetap
w-[..px], min-w, 100vh, h-screen, input text-sm). Tulis satu baris per temuan.
1. Viewport: export viewport di layout root {width:"device-width", initialScale:1,
   viewportFit:"cover"}. Ganti 100vh/h-screen dengan 100dvh/h-dvh. Padding
   env(safe-area-inset-top/bottom) pada header, bottom nav, toast, modal.
2. iOS memperbesar layar saat input fokus bila font <16px: semua input, select,
   textarea memakai text-base di HP (md:text-sm boleh). Tombol dan tautan tinggi
   >=44px. Tanpa efek hover-only.
3. Header toko di HP: logo + ikon keranjang (lencana) + akun. Belum login: tombol
   "Masuk" (teks) dan "Daftar" (primer kecil) SELALU terlihat mulai lebar 360px; di
   bawah 360px hanya "Masuk". Tagline disembunyikan. Kolom cari satu baris penuh di
   bawah. Sudah login: ikon akun membuka menu (nama, Pesanan, Panel Admin untuk ADMIN,
   Keluar).
4. Bottom nav di HP: Beranda, Katalog, Paket, Keranjang (lencana), Akun. Akun belum
   login = sheet berisi tombol Masuk dan Daftar; sudah login = menu akun yang sama.
5. Kartu produk: gambar 1:1, nama maks 2 baris, satuan (muted), harga tebal, tombol
   Tambah atau stepper. Grid 2 kolom di HP (gap 12px), padding halaman px-4.
6. Tata letak halaman (hanya tata letak):
   - Beranda: pencarian, chip jadwal kirim, kategori sebagai chip geser horizontal
     (tanpa deskripsi), "Panen Hari Ini" baris produk geser horizontal.
   - Detail produk: bar bawah menempel (harga + stepper/Tambah) di HP.
   - Keranjang: ringkasan total menempel di bawah dengan tombol Checkout.
   - Checkout: satu kolom di HP berurutan Alamat, Jadwal, Ringkasan; bar bawah
     menempel (total + "Buat pesanan"). AlamatFormModal = sheet layar penuh di HP
     dengan tombol Simpan menempel di bawah. PetaLokasi tinggi 240px. Kalender muat
     di 320px.
7. Gaya anti-slop: tanpa gradien, kaca, blob, emoji, shadow tebal. Radius 10 (tombol,
   input) dan 12 (kartu). Garis tipis border-line. 4 ukuran teks. Spasi kelipatan 4/8.
8. Cek tanpa browser: grep tidak ada 100vh/h-screen; tidak ada lebar tetap >360px pada
   wadah halaman; tidak ada overflow-x liar; tidak ada <input> bertulisan text-xs atau
   text-sm tanpa text-base di HP. Jalankan cek:kontras.
SELESAI JIKA: grep bersih; header dan bottom nav punya Masuk, Daftar, Akun; typecheck,
lint lolos.

## B4 Admin produk, petani, foto, stok (di dalam shell B2)
Tambah menu KATALOG di admin-nav: Produk /admin/produk, Petani /admin/petani. Pakai
komponen B2. Semua aksi: Zod, cek ADMIN di server, hasil lewat notify.
1. Skema (satu migrasi, tambah yang belum ada): Produk.aktif (default true);
   Petani.daerahAsal, aktif; RiwayatStok(varianId, sebelum, sesudah, alasan maks 100,
   olehId, waktu).
2. Upload: POST /api/admin/foto (route handler; ADMIN, selain itu 403). Maks 2 MB. Cek
   byte awal: JPEG FFD8FF, PNG 89504E47, WEBP "RIFF"....WEBP. Jangan percaya mime atau
   ekstensi dari client. Nama crypto.randomUUID + ekstensi hasil cek. Simpan di
   uploads/ (tambah ke .gitignore) lewat src/lib/upload.ts (simpanFoto, hapusFoto;
   pakai modul upload yang sudah ada jika ada). GET /uploads/[nama]: nama cocok
   ^[a-z0-9-]+\.(jpg|png|webp)$ selain itu 404; Content-Type sesuai; Cache-Control
   public, max-age=31536000, immutable. Maks 5 foto per produk, pertama = utama.
3. /admin/produk: cari nama; filter kategori dan status (aktif, arsip, stok rendah <=5,
   habis); paginasi 20. Baris: foto kecil, nama, kategori, petani, varian (harga, stok),
   status. Aksi: ubah stok inline, Ubah, Arsipkan/Aktifkan, "Arsipkan yang dipilih"
   (Dialog).
4. /admin/produk/baru dan /admin/produk/[id], satu komponen form: nama, slug (otomatis,
   unik), kategori, petani (aktif), deskripsi (maks 1000), penyimpanan, tanggal panen
   (+ tombol "Panen hari ini"; simpan awal hari WIB dalam UTC, sama dengan query "Panen
   Hari Ini"), foto, varian 1-6 (satuan, harga integer >0, harga coret opsional >harga
   bila kolomnya ada, stok >=0). Mode ubah: stok hanya teks. Varian yang pernah dipesan
   dinonaktifkan, tidak dihapus.
5. /admin/petani: daftar, tambah, ubah, nonaktifkan.
6. aturStok(varianId, stokDilihat, stokBaru, alasan, olehId): satu transaksi,
   updateMany where {id, stok: stokDilihat}, cek count === 1, tulis RiwayatStok. Count 0
   = tidak mengubah apa pun, notify.peringatan "Stok berubah karena ada pesanan. Muat
   ulang lalu coba lagi."
7. Produk atau varian nonaktif: hilang dari katalog, pencarian, saran, Panen Hari Ini,
   paket; detail 404; keranjang dan pesanan menolak "{nama} sudah tidak dijual". Setelah
   simpan, ubah stok, arsip: revalidatePath /, /produk, /paket.
8. Test Vitest: skema produk; validator foto (jpg/png/webp lolos, .exe bernama .jpg
   ditolak, >2 MB ditolak, nama di luar pola ditolak); aturStok dengan stokDilihat usang
   tidak mengubah stok.
9. AGENTS.md +3 baris: stok admin hanya lewat aturStok; produk hanya diarsipkan; foto di
   uploads/ lewat src/lib/upload.ts.
SELESAI JIKA: produk 2 varian + 2 foto muncul di katalog; arsip menghilangkan dari
katalog dan tidak bisa dibeli; non-admin ditolak di halaman dan route upload; typecheck,
lint, test lolos.

## B5 Konfirmasi pembayaran QRIS (sempurnakan yang sudah ada)
Langkah 0: satu baris status per butir a-g (ada, rusak, belum). Kerjakan yang kurang.
Aksi: Zod, ADMIN di server, notify. ubahStatusPesanan false -> notify.peringatan "Status
pesanan sudah berubah. Muat ulang halaman."
a. Cari di /admin/pesanan (semua tab): teks -> huruf besar -> contains nomorPesanan. Isi
   6+ digit = telepon: buang awalan 0/62/+62, contains pada telepon alamat pesanan.
b. Lencana "Perlu dicek" di menu Pesanan (sidebar) + ringkasan di atas daftar.
c. Tombol "Terima" di baris tab "Perlu dicek" memakai Dialog terima yang sama dengan
   halaman detail: nomor, nama, nominal, waktu ditandai. Tombol Terima aktif setelah
   centang "Sudah saya cocokkan dengan mutasi rekening atau e-wallet."
d. Setelah diterima: notify.sukses + aksi "Beri tahu pelanggan" (buatLinkWa ke telepon
   pelanggan): "Halo {nama}, pembayaran pesanan {nomor} sebesar Rp X sudah kami terima.
   Pesananmu diproses dan dikirim {hari, tanggal} ({slot}). Terima kasih."
e. "Minta bukti ulang" (status tetap): WhatsApp "Halo {nama}, bukti pembayaran pesanan
   {nomor} belum bisa kami cocokkan. Mohon kirim ulang foto bukti transfer, nominalnya
   Rp X."
f. Pesanan.batalOtomatis (boolean, default false; diisi true oleh bereskanKedaluwarsa).
   Tombol "Pulihkan dan terima pembayaran" di detail, hanya status dibatalkan +
   batalOtomatis. pulihkanDanTerima(id, adminId), satu transaksi: ambil stok tiap item
   (updateMany where stok >= jumlah, cek count; gagal satu = batalkan semua, notify.galat
   "Stok {nama} tinggal {n}, pesanan tidak bisa dipulihkan. Hubungi pelanggan untuk
   pengembalian dana."), ambil kembali kuota slot dan voucher, lalu ubahStatusPesanan
   dibatalkan -> diproses dengan opsi pulihkan:true (transisi sah HANYA jika opsi true
   dan batalOtomatis true), catatan "Dipulihkan admin setelah pembayaran diterima".
   Pesanan dibatalkan pelanggan atau admin tidak bisa dipulihkan.
g. /pesanan/[id] pelanggan, batalOtomatis: "Pesanan dibatalkan karena melewati batas
   waktu bayar. Sudah transfer? Hubungi admin lewat WhatsApp." + buatLinkWa ke WA_ADMIN
   "Halo, saya sudah membayar pesanan {nomor} tapi pesanannya dibatalkan otomatis."
Test: normalisasi telepon (0857, 62857, +62857 sama); pulihkanDanTerima: berhasil bila
stok cukup, gagal tanpa perubahan bila kurang, ditolak untuk dibatalkan manual, dua kali
panggil = sekali berhasil (test database bila DATABASE_URL_TEST terisi).
AGENTS.md +1 baris: pesanan dibatalkan hanya hidup lewat pulihkanDanTerima.
SELESAI JIKA: pencarian nomor pesanan dan telepon menemukan pesanan; tombol Terima mati
sebelum dicentang; tombol WhatsApp membuka teks terisi; typecheck, lint, test lolos.

## B6 Foto produk: unggah manual ATAU cari otomatis dari Pexels
Jika /admin/produk atau src/lib/upload.ts tidak ada, BERHENTI (B4 belum selesai).
Google tidak dipakai (API ditutup untuk pengguna baru, scraping dilarang).
Env PEXELS_API_KEY (server saja). Kosong = tab pencarian menampilkan "Isi PEXELS_API_KEY
di .env untuk pencarian otomatis", unggah manual tetap jalan.
1. Skema: foto produk tambah sumber ("unggah"/"pexels", default "unggah"), kreditNama,
   kreditUrl (nullable), perluDicek (boolean). Produk tambah kataKunciFoto (maks 60).
2. src/lib/foto-pexels.ts (import "server-only"): cariFoto(kueri): GET
   https://api.pexels.com/v1/search, header Authorization berisi kunci, per_page 9.
   Tambah orientation=square dan locale=id-ID hanya jika ada di
   https://www.pexels.com/api/documentation/. Cache memori 1 jam. Kueri: kataKunciFoto,
   atau nama produk tanpa kata satuan (angka, gr, kg, ikat, pack, petik, segar). Hasil
   <3: pakai kamus Indonesia -> Inggris (src/lib/kamus-foto.ts, dari kata benda di
   seed). simpanFotoPexels(produkId, pexelsId): client hanya kirim id; server ambil
   detail GET /v1/photos/{id}, unduh dengan syarat host persis images.pexels.com, https,
   redirect ditolak, timeout 10 detik, maks 2 MB, cek byte awal gambar. Unduh dan
   validasi DULU di luar transaksi, baru tulis ke database dalam satu operasi singkat.
   Simpan lewat src/lib/upload.ts dengan sumber dan kredit. Tanpa hotlink ke pembeli.
3. Route (ADMIN, selain itu 403, Zod): POST /api/admin/foto/cari {kueri}; POST
   /api/admin/foto/pilih {produkId, pexelsIds[]} (maks sisa slot); POST
   /api/admin/foto/otomatis {produkId} (hasil pertama, perluDicek true).
4. Form produk: dua tab "Unggah sendiri" dan "Cari otomatis" (kata kunci bisa diubah,
   tombol Cari, grid 9 pratinjau pakai <img> lazy referrerPolicy="no-referrer", teks
   "Foto: {fotografer}", tombol "Pakai foto terpilih"). Semua tombol type="button".
5. /admin/produk: tombol "Isi foto otomatis" untuk produk aktif tanpa foto (Dialog, maks
   20 per klik, client memanggil route otomatis berurutan jeda 300 ms, progres "5 dari
   20"). Filter "Foto otomatis belum dicek", aksi "Setujui" dan "Ganti foto".
6. Pembeli: detail produk "Foto: {nama} di Pexels" (tautan rel noopener noreferrer)
   untuk foto Pexels; footer tautan "Foto produk dari Pexels" ke https://www.pexels.com
   hanya jika ada foto Pexels aktif.
7. Test (fetch dimock): pembentuk kueri; validator host (images.pexels.com lolos; http,
   evil.com, pexels.com.evil.com, redirect ditolak); route menolak non-admin (403).
8. AGENTS.md +2 baris: foto Pexels hanya lewat simpanFotoPexels; PEXELS_API_KEY tidak
   boleh ke client. Keterbatasan PETA: foto stok bukan produk asli.
SELESAI JIKA: kandidat tampil dan foto terpilih tersimpan; unggah manual tetap jalan;
tanpa kunci aplikasi tidak error; typecheck, lint, test lolos.

## B7 SEO, aksesibilitas, test, README (tanpa fitur baru, tanpa Playwright)
1. Metadata unik per halaman; sitemap.ts (halaman publik, produk aktif, paket);
   robots.ts (admin, keranjang, checkout, pesanan, akun tidak diindeks); JSON-LD Product.
2. Semua input punya label; dialog menjebak fokus dan menutup dengan Esc; target sentuh
   >=44px; alt gambar bermakna; jalankan cek:kontras.
3. Periksa query N+1 di daftar produk dan pesanan; tambah indeks di kolom filter;
   next/image dengan sizes benar.
4. Test Vitest: hitungTotal dan ongkir (batas 1.0 dan 1.01 km, gratis ongkir, minimal
   belanja), transisi status, voucher.
5. Audit grep dan perbaiki: console.log, TODO, tipe any, impor tak terpakai, komentar
   yang hanya mengulang kode, warna hardcode di luar globals.css.
6. README: cara menjalankan, variabel env (tanpa nilai rahasia dan tanpa alamat toko),
   perintah, struktur folder. Singkat, tanpa emoji.
SELESAI JIKA: typecheck, lint, build, test lolos; audit grep bersih.

## B8 Audit antislop (hanya jika AKTIFKAN B8; pasang skill dulu: npx antislop-ai)
Mode After. Tampilkan daftar skill antislop yang terbaca (antislop, antislop-ui,
antislop-copywriting, antislop-human, antislop-layoutmobile, antislop-code). Ada yang
tidak terbaca: BERHENTI, jangan menulis aturannya dari ingatan. Buat DESIGN.md dari
fakta proyek jika belum ada (token terang/gelap, font, tujuan produk, nada teks).
Audit TANPA mengubah kode, tiap skill pada area relevan (grep, rentang baris). Tulis
temuan bernomor ke docs/AUDIT.md + laporan Delivery Gate PASS/FAIL apa adanya. BERHENTI,
tunggu pemilik menyetujui nomor yang diperbaiki.