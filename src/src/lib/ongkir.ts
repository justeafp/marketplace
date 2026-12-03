import "server-only";

export interface Koordinat {
  lat: number;
  lng: number;
}

/**
 * Menghitung jarak garis lurus antara dua titik koordinat bumi (Haversine formula).
 * R = 6371 km
 */
export function jarakGarisLurus(a: Koordinat, b: Koordinat): number {
  const R = 6371; // Radius bumi dalam kilometer
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;

  const lat1 = (a.lat * Math.PI) / 180;
  const lat2 = (b.lat * Math.PI) / 180;

  const sinDLat = Math.sin(dLat / 2);
  const sinDLng = Math.sin(dLng / 2);

  const aVal =
    sinDLat * sinDLat +
    Math.cos(lat1) * Math.cos(lat2) * sinDLng * sinDLng;

  const c = 2 * Math.atan2(Math.sqrt(aVal), Math.sqrt(1 - aVal));
  return R * c;
}

/**
 * Menghitung estimasi jarak tempuh jalan raya dengan faktor jalan (default 1.3).
 */
export function jarakTempuhKm(a: Koordinat, b: Koordinat, faktor: number = 1.3): number {
  const lurus = jarakGarisLurus(a, b);
  return lurus * faktor;
}

/**
 * Menghitung tarif ongkos kirim dari jarak tempuh:
 * - Jarak dibulatkan ke atas ke km penuh (ceil), dengan offset floating point 1e-9.
 * - Minimal dihitung 1 km.
 * - Ongkir = km * tarifPerKm.
 * Contoh: 0.3 km -> 1 km (Rp5.000), 1.0 km -> 1 km, 1.01 km -> 2 km (Rp10.000), 3.2 km -> 4 km (Rp20.000).
 */
export function hitungOngkir(
  jarakKm: number,
  tarifPerKm: number = 5000
): { km: number; ongkir: number } {
  const kmBulat = Math.max(1, Math.ceil(jarakKm - 1e-9));
  const ongkir = kmBulat * tarifPerKm;
  return { km: kmBulat, ongkir };
}

/**
 * Satu pintu perhitungan jarak dan ongkir dari titik toko ke titik pembeli.
 */
export function hitungJarak(
  toko: Koordinat,
  pembeli: Koordinat,
  faktorJalan: number = 1.3,
  tarifPerKm: number = 5000
): { jarakGarisLurusKm: number; jarakTempuh: number; km: number; ongkir: number } {
  const lurus = jarakGarisLurus(toko, pembeli);
  const tempuh = lurus * faktorJalan;
  const { km, ongkir } = hitungOngkir(tempuh, tarifPerKm);
  return {
    jarakGarisLurusKm: lurus,
    jarakTempuh: tempuh,
    km,
    ongkir,
  };
}
