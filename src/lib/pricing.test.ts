import { describe, it, expect, vi } from "vitest";
import { z } from "zod";
import { hitungTotal } from "./pricing";
import { jarakGarisLurus, hitungOngkir } from "./ongkir";

// --- Mock server-only karena tes berjalan di luar Next.js server ---
vi.mock("server-only", () => ({}));

describe("jarakGarisLurus (haversine)", () => {
  it("1 derajat lintang ~ 111.2 km (toleransi 0.5%)", () => {
    const a = { lat: 0, lng: 0 };
    const b = { lat: 1, lng: 0 };
    const jarak = jarakGarisLurus(a, b);
    expect(jarak).toBeCloseTo(111.195, 0); // toleransi sekitar 0.5%
    expect(Math.abs(jarak - 111.195) / 111.195).toBeLessThan(0.005);
  });

  it("titik yang sama menghasilkan jarak 0", () => {
    const p = { lat: -7.2575, lng: 112.7521 };
    expect(jarakGarisLurus(p, p)).toBe(0);
  });
});

describe("hitungOngkir", () => {
  it("0.3 km → 1 km (Rp 5.000)", () => {
    const r = hitungOngkir(0.3, 5000);
    expect(r.km).toBe(1);
    expect(r.ongkir).toBe(5000);
  });

  it("1.0 km → tepat 1 km (Rp 5.000)", () => {
    const r = hitungOngkir(1.0, 5000);
    expect(r.km).toBe(1);
    expect(r.ongkir).toBe(5000);
  });

  it("1.01 km → 2 km (Rp 10.000)", () => {
    const r = hitungOngkir(1.01, 5000);
    expect(r.km).toBe(2);
    expect(r.ongkir).toBe(10000);
  });

  it("3.2 km → 4 km (Rp 20.000)", () => {
    const r = hitungOngkir(3.2, 5000);
    expect(r.km).toBe(4);
    expect(r.ongkir).toBe(20000);
  });

  it("minimal 1 km walau jarak 0", () => {
    const r = hitungOngkir(0, 5000);
    expect(r.km).toBe(1);
    expect(r.ongkir).toBe(5000);
  });
});

describe("hitungTotal", () => {
  const shipping = {
    baseFee: 10000,
    minSpend: 30000,
    freeShippingMin: 100000,
  };

  it("memberi kode alasan bila titik toko/alamat/jarak tidak siap", () => {
    const items = [{ price: 50000, quantity: 1 }];
    expect(hitungTotal({ items, shipping: { ...shipping, tokoSiap: false } }).reason?.code)
      .toBe("TOKO_BELUM_DIATUR");
    expect(hitungTotal({ items, shipping: { ...shipping, alamatBertitik: false } }).reason?.code)
      .toBe("ALAMAT_TANPA_TITIK");
    expect(hitungTotal({ items, shipping: { ...shipping, dalamJangkauan: false } }).reason?.code)
      .toBe("DI_LUAR_JANGKAUAN");
  });

  it("menghitung subtotal dan ongkir standar", () => {
    const items = [
      { price: 15000, quantity: 2 }, // 30.000
      { price: 20000, quantity: 1 }, // 20.000 → subtotal 50.000
    ];
    const result = hitungTotal({ items, shipping });
    expect(result.subtotal).toBe(50000);
    expect(result.discount).toBe(0);
    expect(result.shippingFee).toBe(10000);
    expect(result.total).toBe(60000);
    expect(result.isEligibleForOrder).toBe(true);
    expect(result.isFreeShipping).toBe(false);
    expect(result.freeShippingShortfall).toBe(50000);
  });

  it("gratis ongkir jika subtotal mencapai ambang", () => {
    const items = [{ price: 50000, quantity: 2 }]; // 100.000
    const result = hitungTotal({ items, shipping });
    expect(result.subtotal).toBe(100000);
    expect(result.shippingFee).toBe(0);
    expect(result.isFreeShipping).toBe(true);
    expect(result.total).toBe(100000);
  });

  it("mendeteksi jika belum memenuhi minimal belanja", () => {
    const items = [{ price: 10000, quantity: 2 }]; // 20.000 (< 30.000)
    const result = hitungTotal({ items, shipping });
    expect(result.subtotal).toBe(20000);
    expect(result.isEligibleForOrder).toBe(false);
    expect(result.minSpendShortfall).toBe(10000);
  });

  it("di luar jangkauan → tetap menghitung, diblokir di action", () => {
    // hitungTotal tidak tahu tentang jarak; pemblokiran terjadi di createOrderAction
    const items = [{ price: 50000, quantity: 1 }];
    const result = hitungTotal({ items, shipping: { ...shipping, baseFee: 999999 } });
    expect(result.shippingFee).toBe(999999);
  });

  it("tanpa koordinat → tetap menghitung (koordinat diblokir di action)", () => {
    const items = [{ price: 50000, quantity: 1 }];
    const result = hitungTotal({ items, shipping });
    expect(result.isEligibleForOrder).toBe(true);
  });

  it("menghitung diskon voucher persentase dengan maxDiscount", () => {
    const items = [{ price: 200000, quantity: 1 }];
    const voucher = {
      discountType: "PERCENT",
      discountValue: 10,
      maxDiscount: 15000,
      minSpend: 50000,
    };
    const result = hitungTotal({ items, shipping, voucher });
    expect(result.subtotal).toBe(200000);
    expect(result.discount).toBe(15000);
    expect(result.shippingFee).toBe(0); // gratis
    expect(result.total).toBe(185000);
  });

  it("menghitung diskon voucher nominal tetap (FIXED)", () => {
    const items = [{ price: 60000, quantity: 1 }];
    const voucher = {
      discountType: "FIXED",
      discountValue: 20000,
      maxDiscount: null,
      minSpend: 50000,
    };
    const result = hitungTotal({ items, shipping, voucher });
    expect(result.subtotal).toBe(60000);
    expect(result.discount).toBe(20000);
    expect(result.shippingFee).toBe(10000);
    expect(result.total).toBe(50000);
  });

  it("mengabaikan voucher jika subtotal tidak memenuhi syarat voucher", () => {
    const items = [{ price: 40000, quantity: 1 }];
    const voucher = {
      discountType: "FIXED",
      discountValue: 20000,
      maxDiscount: null,
      minSpend: 50000,
    };
    const result = hitungTotal({ items, shipping, voucher });
    expect(result.subtotal).toBe(40000);
    expect(result.discount).toBe(0);
    expect(result.total).toBe(50000); // 40.000 + 10.000
  });
});

describe("validasi koordinat Zod", () => {
  const coordSchema = z.object({
    lat: z.number().min(-90).max(90),
    lng: z.number().min(-180).max(180),
  });

  it("lat/lng valid lolos", () => {
    expect(coordSchema.safeParse({ lat: -7.25, lng: 112.75 }).success).toBe(true);
  });

  it("lat terlalu besar gagal", () => {
    expect(coordSchema.safeParse({ lat: 91, lng: 112 }).success).toBe(false);
  });

  it("lng terlalu kecil gagal", () => {
    expect(coordSchema.safeParse({ lat: -7, lng: -181 }).success).toBe(false);
  });
});
