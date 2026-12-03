#!/usr/bin/env bash
# Startup untuk panel KiosPanel (Node 20). Panel cukup menjalankan: bash ./start.sh
set -e
cd "$(dirname "$0")"

# Install dependensi bila belum ada. --legacy-peer-deps karena konflik peer vitest/@types/node.
if [ ! -d node_modules ]; then
  npm install --no-audit --no-fund --legacy-peer-deps
fi

# Prisma client wajib di-generate sebelum build/start.
npx prisma generate

# Build hanya bila belum ada. Batas memori 1536 MB agar muat di paket 2 GB.
if [ ! -f .next/BUILD_ID ]; then
  NODE_OPTIONS=--max-old-space-size=1536 npm run build
fi

# PORT dan HOSTNAME diambil dari .env (10376 / 0.0.0.0).
exec npm start
