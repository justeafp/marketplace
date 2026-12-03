export interface HitungTotalItem {
  price: number; // harga satuan aktual setelah promo produk jika ada
  quantity: number;
}

export interface HitungTotalInput {
  items: HitungTotalItem[];
  shipping: {
    baseFee: number; // ongkir yang dihitung dari hitungOngkir(jarakTempuhKm)
    minSpend: number; // minimal belanja toko
    freeShippingMin: number; // ambang gratis ongkir toko
    // Opsional: dipakai UI/action untuk memberi alasan yang jelas.
    tokoSiap?: boolean; // titik toko sudah diatur admin
    alamatBertitik?: boolean; // alamat pembeli punya koordinat
    dalamJangkauan?: boolean; // jarak masih dalam batas toko
  };
  voucher?: {
    discountType: "PERCENT" | "FIXED" | string;
    discountValue: number;
    maxDiscount: number | null;
    minSpend: number;
  } | null;
}

export type AlasanOngkir =
  | "TOKO_BELUM_DIATUR"
  | "ALAMAT_TANPA_TITIK"
  | "DI_LUAR_JANGKAUAN";

export interface HitungTotalReason {
  code: AlasanOngkir | null;
  message: string | null;
}

export interface HitungTotalResult {
  subtotal: number;
  discount: number;
  shippingFee: number;
  total: number;
  isEligibleForOrder: boolean;
  minSpendShortfall: number;
  isFreeShipping: boolean;
  freeShippingShortfall: number;
  reason: HitungTotalReason | null;
}

/**
 * Menghitung rincian pembayaran secara deterministik dan aman di server.
 * Harga, diskon, dan ongkir tidak dapat dimanipulasi oleh client.
 * Ongkir selalu dari hitungOngkir berbasis koordinat alamat di server.
 */
export function hitungTotal({
  items,
  shipping,
  voucher,
}: HitungTotalInput): HitungTotalResult {
  // 1. Subtotal belanja
  const subtotal = items.reduce((acc, it) => {
    const qty = Math.max(0, it.quantity);
    const prc = Math.max(0, it.price);
    return acc + qty * prc;
  }, 0);

  // 2. Alasan pengetahuan (opsional dari caller yang sudah memvalidasi
  //    koordinat & jarak di server). Kosong = tidak ada alasan tambahan.
  const reasonCode: AlasanOngkir | null =
    shipping.tokoSiap === false
      ? "TOKO_BELUM_DIATUR"
      : shipping.alamatBertitik === false
        ? "ALAMAT_TANPA_TITIK"
        : shipping.dalamJangkauan === false
          ? "DI_LUAR_JANGKAUAN"
          : null;

  // 3. Cek kelayakan minimal belanja toko
  const isEligibleForOrder = subtotal >= shipping.minSpend;
  const minSpendShortfall = Math.max(0, shipping.minSpend - subtotal);

  // 3. Diskon Voucher
  let discount = 0;
  if (voucher && subtotal >= voucher.minSpend) {
    if (voucher.discountType === "PERCENT") {
      const calculated = Math.round((subtotal * voucher.discountValue) / 100);
      discount =
        voucher.maxDiscount !== null
          ? Math.min(calculated, voucher.maxDiscount)
          : calculated;
    } else if (voucher.discountType === "FIXED") {
      discount = Math.min(subtotal, voucher.discountValue);
    }
  }

  // 4. Ongkos kirim dan ambang gratis ongkir
  const isFreeShipping = subtotal >= shipping.freeShippingMin;
  const freeShippingShortfall = Math.max(
    0,
    shipping.freeShippingMin - subtotal
  );
  const shippingFee = isFreeShipping ? 0 : shipping.baseFee;

  // 5. Total akhir
  const total = Math.max(0, subtotal - discount + shippingFee);

  return {
    subtotal,
    discount,
    shippingFee,
    total,
    isEligibleForOrder,
    minSpendShortfall,
    isFreeShipping,
    freeShippingShortfall,
    reason: reasonCode
      ? { code: reasonCode, message: REASON_MESSAGES[reasonCode] }
      : null,
  };
}

const REASON_MESSAGES: Record<AlasanOngkir, string> = {
  TOKO_BELUM_DIATUR: "Ongkir belum bisa dihitung. Hubungi admin untuk mengatur titik toko.",
  ALAMAT_TANPA_TITIK: "Alamat ini belum punya titik di peta.",
  DI_LUAR_JANGKAUAN: "Titik ini di luar jangkauan pengiriman toko.",
};
