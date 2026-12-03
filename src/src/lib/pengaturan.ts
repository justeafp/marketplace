import "server-only";
import { prisma } from "@/lib/prisma";

export interface PengaturanTokoData {
  tokoLat: number | null;
  tokoLng: number | null;
  ratePerKm: number;
  roadFactor: number;
  maxDistanceKm: number;
  minSpend: number;
  freeShippingMin: number;
  maxDaysAhead: number;
}

const DEFAULT_SETTINGS: PengaturanTokoData = {
  tokoLat: null,
  tokoLng: null,
  ratePerKm: 5000,
  roadFactor: 1.3,
  maxDistanceKm: 20,
  minSpend: 30000,
  freeShippingMin: 100000,
  maxDaysAhead: 14,
};

/**
 * Mengambil baris pengaturan toko tunggal (id = 'toko_utama').
 * Jika belum ada, otomatis membuat baris awal dengan nilai default.
 *
 * Menggunakan upsert (bukan findUnique lalu create) agar aman saat dipanggil
 * bersamaan — mis. halaman checkout memanggil fungsi ini dua kali dalam satu
 * request. Dengan upsert tidak mungkin terjadi konflik unique constraint
 * pada id, dan baris yang sudah ada tidak akan ditimpa (update kosong).
 */
export async function ambilPengaturan(): Promise<PengaturanTokoData> {
  const settings = await prisma.storeSettings.upsert({
    where: { id: "toko_utama" },
    create: {
      id: "toko_utama",
      ratePerKm: DEFAULT_SETTINGS.ratePerKm,
      roadFactor: DEFAULT_SETTINGS.roadFactor,
      maxDistanceKm: DEFAULT_SETTINGS.maxDistanceKm,
      minSpend: DEFAULT_SETTINGS.minSpend,
      freeShippingMin: DEFAULT_SETTINGS.freeShippingMin,
      maxDaysAhead: DEFAULT_SETTINGS.maxDaysAhead,
    },
    update: {},
  });

  return {
    tokoLat: settings.tokoLat,
    tokoLng: settings.tokoLng,
    ratePerKm: settings.ratePerKm,
    roadFactor: settings.roadFactor,
    maxDistanceKm: settings.maxDistanceKm,
    minSpend: settings.minSpend,
    freeShippingMin: settings.freeShippingMin,
    maxDaysAhead: settings.maxDaysAhead,
  };
}
