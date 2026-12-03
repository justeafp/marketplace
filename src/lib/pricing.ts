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
  };
  voucher?: {
    discountType: "PERCENT" | "FIXED" | string;
    discountValue: number;
    maxDiscount: number | null;
    minSpend: number;
  } | null;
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

  // 2. Cek kelayakan minimal belanja toko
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
  };
}
