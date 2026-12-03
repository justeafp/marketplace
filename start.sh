#!/usr/bin/env bash
# Custom startup Pterodactyl untuk web Next.js (rensth).
# Satu baris di panel: bash ./start.sh
set -e
cd "$(dirname "$0")"

# Install dependensi bila belum ada (aman dijalankan ulang).
if [ ! -d node_modules ]; then
  npm install --no-audit --no-fund
fi

# Prisma client wajib di-generate sebelum build/start.
npx prisma generate

# Build hanya bila belum ada (Pterodactyl sering restart tanpa build command).
if [ ! -f .next/BUILD_ID ]; then
  npm run build
fi

# PORT & HOSTNAME diambil dari environment panel / .env (10376 / 0.0.0.0).
exec npm start
