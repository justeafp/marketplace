<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Aturan Fase Berikutnya
- Awal sesi: baca AGENTS.md dan docs/PETA.md saja. Buka PETA-OTOMATIS.md hanya jika butuh daftar rute, model, env, atau export. Jangan menjelajahi repo.
- Percayai peta, buka hanya file yang disebut untuk tugasmu. Jika peta bertentangan dengan kode, kode yang benar: perbaiki barisnya.
- Akhir fase: jalankan skrip peta, perbarui HANYA baris PETA.md yang terdampak, tambah satu baris di Status fase, jaga maksimal 200 baris.
- Status pesanan hanya lewat ubahStatusPesanan; pembayaran diterima hanya lewat terimaPembayaran oleh ADMIN; stok dikurangi hanya dengan updateMany bersyarat.
- Koordinat dan alamat toko hanya di server (server-only), tidak pernah di client, log, PETA, atau README.
- Ongkir hanya lewat hitungOngkir dari koordinat alamat di server; Nominatim hanya lewat src/lib/nominatim.ts (1 per detik, User-Agent, cache, tanpa autocomplete).
- Umpan balik aksi pengguna lewat notify, bukan alert.
- Rute baru yang mengambil data wajib punya loading.tsx.
- Animasi hanya opacity/transform, 120-240 ms, memakai utilitas di globals.css.
- Harga dan ketersediaan paket hanya dari server.
- Stok paket selalu dihitung dari isinya.
- Jangan hardcode warna.

## Lingkungan (Cline, Windows PowerShell)
- Jangan menjalankan npm run dev atau npm start dan jangan memakai
  browser_action. Server dijalankan pemilik di terminal lain.
- Shell adalah PowerShell: jangan memakai && atau sintaks bash, jalankan
  perintah satu per satu.
- Jangan membaca file .env. Nama variabel ada di .env.example.