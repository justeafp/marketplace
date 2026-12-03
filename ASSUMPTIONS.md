# rensth - Assumptions & Architecture Decisions

## Database & Environment
- **Database Engine**: Prisma memakai SQLite (`file:./dev.db`) untuk pengembangan mandiri dan build yang andal. Hindari fitur spesifik engine lain; uji integrasi memakai file SQLite terpisah lewat `DATABASE_URL_TEST`.
- **Date & Harvest Times**: Real timestamps set to WIB (UTC+7). Products marked for "Panen Hari Ini" have `harvestedAt` within today's WIB date range.
- **Pricing & Units**: All prices in IDR (Rupiah), units available: `gr`, `kg`, `ikat`, `pack`.
- **Delivery Slots**: Morning (Pagi 06:00 - 09:00), Midday (Siang 10:00 - 13:00), Afternoon (Sore 15:00 - 18:00). Stored in cookie `rensth_delivery_slot`.
- **Images**: High-contrast, clean inline SVG neutral local placeholders stored in `/public/images/placeholders/` with 1:1 aspect ratio.
