# Proyek sekul (Next.js 16 + Prisma)
- Hasil ekstrak arsip.zip ada di root. Entry: start.sh (bash ./start.sh).
- start.sh: npm install (hanya bila node_modules belum ada), npx prisma generate, build (hanya bila .next/BUILD_ID belum ada), lalu npm start.
- Startup command panel: bash ./start.sh. Jangan pakai default panel (npm install tiap start).
- Port app: 10557 (panel). Cek .env: PORT harus sama dengan port panel.
- node_modules sudah terpasang (npm install --legacy-peer-deps). Perlu npx prisma generate setelah install.
