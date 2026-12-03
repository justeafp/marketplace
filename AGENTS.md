## Database (SQLite)
- Hanya Prisma Client. Hindari $queryRaw/$executeRaw, kolom array (String[]),
  mode: "insensitive", dan createMany dengan skipDuplicates.
- Uang Int rupiah. Waktu disimpan UTC, tampil WIB.
- Jangan ada panggilan jaringan (fetch, Nominatim, Pexels) di dalam
  prisma.$transaction. SQLite mengunci seluruh database selama transaksi.

## Mode hemat (model kecil)
- Kerjakan butir berurutan. Satu butir selesai, baru lanjut.
- Cari dengan grep, baca rentang baris (maks 150 baris sekali baca). Jangan
  baca ulang file yang baru ditulis.
- Edit bagian yang berubah, jangan tulis ulang file.
- typecheck dan lint sekali di akhir. Gagal: perbaiki hanya galat yang
  disebut, maks 2 putaran, sisanya dilaporkan.
- Buntu atau ragu: berhenti dan tulis satu kalimat masalahnya.

## Lingkungan (Cline, Windows PowerShell)
- Jangan menjalankan npm run dev atau npm start dan jangan memakai
  browser_action. Server dijalankan pemilik di terminal lain.
- Shell adalah PowerShell: jangan memakai && atau sintaks bash.
- Jangan membaca file .env. Nama variabel ada di .env.example.
## Katalog & Produk (B4)
- Stok admin hanya diubah lewat aturStok (optimistic lock updateMany bersyarat).
- Produk tidak dihapus dari database, melainkan hanya diarsipkan (active: false).
- File foto disimpan di uploads/ lewat helper src/lib/upload.ts.

## Pesanan (B5)
- Pesanan dibatalkan hanya hidup lewat pulihkanDanTerima.
