import { describe, it, expect } from "vitest";
import {
  buatLinkWa,
  buatLinkWaNotifTerima,
  buatLinkWaMintaBuktiUlang,
  buatLinkWaBatalOtomatis,
  normalisasiTelepon,
  isValidTransition,
  generateOrderNumber,
  OrderStatus,
} from "../src/lib/order";

describe("Fungsi Inti Pesanan & WhatsApp (Tanpa Database)", () => {
  describe("normalisasiTelepon", () => {
    it("menghasilkan string identik untuk awalan 0857, 62857, dan +62857", () => {
      const dari0 = normalisasiTelepon("0857");
      const dari62 = normalisasiTelepon("62857");
      const dariPlus62 = normalisasiTelepon("+62857");

      expect(dari0).toBe("857");
      expect(dari62).toBe("857");
      expect(dariPlus62).toBe("857");
      expect(dari0).toBe(dari62);
      expect(dari62).toBe(dariPlus62);
    });

    it("membersihkan spasi, tanda strip, dan karakter non-digit", () => {
      expect(normalisasiTelepon("+62 857-1234-5678")).toBe("85712345678");
      expect(normalisasiTelepon("0857 1234 5678")).toBe("85712345678");
    });
  });

  describe("buatLinkWa dan Template Pesan B5", () => {
    it("mengonversi nomor awalan 08xx menjadi 628xx", () => {
      const link = buatLinkWa("081234567890", "Halo test");
      expect(link).toBe("https://wa.me/6281234567890?text=Halo%20test");
    });

    it("mengonversi nomor awalan +62xx menjadi 62xx", () => {
      const link = buatLinkWa("+628987654321", "Halo pesanan RNS-123");
      expect(link).toBe("https://wa.me/628987654321?text=Halo%20pesanan%20RNS-123");
    });

    it("menangani nomor dengan spasi dan tanda hubung", () => {
      const link = buatLinkWa("0812-3456-7890", "Test pesan");
      expect(link).toBe("https://wa.me/6281234567890?text=Test%20pesan");
    });

    it("melakukan encoding URL karakter khusus pada pesan", () => {
      const link = buatLinkWa("628111111", "Rp 50.000 & kopi/teh?");
      expect(link).toBe("https://wa.me/628111111?text=Rp%2050.000%20%26%20kopi%2Fteh%3F");
    });

    it("menghasilkan teks buatLinkWaNotifTerima dengan format hari, tanggal, slot", () => {
      const link = buatLinkWaNotifTerima({
        telepon: "08123456789",
        nama: "Budi",
        nomorPesanan: "RNS-261127-ABCD",
        total: 50000,
        deliveryDate: new Date("2026-11-28T00:00:00Z"),
        deliverySlotTime: "06:00 - 09:00",
      });
      expect(link).toContain("https://wa.me/628123456789?text=");
      expect(link).toContain("Halo%20Budi");
      expect(link).toContain("RNS-261127-ABCD");
      expect(link).toContain("Rp%C2%A050.000"); // or Rp 50.000
      expect(link).toContain("Terima%20kasih");
    });

    it("menghasilkan teks buatLinkWaMintaBuktiUlang dengan format nominal", () => {
      const link = buatLinkWaMintaBuktiUlang({
        telepon: "08123456789",
        nama: "Siti",
        nomorPesanan: "RNS-261127-EFGH",
        total: 75000,
      });
      expect(link).toContain("https://wa.me/628123456789?text=");
      expect(link).toContain("Halo%20Siti");
      expect(link).toContain("belum%20bisa%20kami%20cocokkan");
      expect(link).toContain("Mohon%20kirim%20ulang%20foto%20bukti%20transfer");
    });

    it("menghasilkan teks buatLinkWaBatalOtomatis", () => {
      const link = buatLinkWaBatalOtomatis("628570000", "RNS-261127-XYZW");
      expect(link).toBe(
        "https://wa.me/628570000?text=Halo%2C%20saya%20sudah%20membayar%20pesanan%20RNS-261127-XYZW%20tapi%20pesanannya%20dibatalkan%20otomatis."
      );
    });
  });

  describe("Pemetaan Transisi Status Pesanan", () => {
    it("mengizinkan transisi sah", () => {
      expect(
        isValidTransition(OrderStatus.MENUNGGU_PEMBAYARAN, OrderStatus.DIPROSES)
      ).toBe(true);
      expect(
        isValidTransition(OrderStatus.MENUNGGU_PEMBAYARAN, OrderStatus.DIBATALKAN)
      ).toBe(true);
      expect(
        isValidTransition(OrderStatus.DIPROSES, OrderStatus.DIKEMAS)
      ).toBe(true);
      expect(
        isValidTransition(OrderStatus.DIKEMAS, OrderStatus.DIKIRIM)
      ).toBe(true);
      expect(
        isValidTransition(OrderStatus.DIKIRIM, OrderStatus.SELESAI)
      ).toBe(true);
    });

    it("menolak transisi tidak sah / melompat", () => {
      expect(
        isValidTransition(OrderStatus.MENUNGGU_PEMBAYARAN, OrderStatus.SELESAI)
      ).toBe(false);
      expect(
        isValidTransition(OrderStatus.DIPROSES, OrderStatus.SELESAI)
      ).toBe(false);
      expect(
        isValidTransition(OrderStatus.SELESAI, OrderStatus.DIPROSES)
      ).toBe(false);
      expect(
        isValidTransition(OrderStatus.DIBATALKAN, OrderStatus.DIPROSES)
      ).toBe(false);
      expect(
        isValidTransition(OrderStatus.DIKIRIM, OrderStatus.DIBATALKAN)
      ).toBe(false);
    });

    it("mengizinkan transisi DIBATALKAN -> DIPROSES HANYA jika opsi.pulihkan true", () => {
      expect(
        isValidTransition(OrderStatus.DIBATALKAN, OrderStatus.DIPROSES)
      ).toBe(false);
      expect(
        isValidTransition(OrderStatus.DIBATALKAN, OrderStatus.DIPROSES, {
          pulihkan: false,
        })
      ).toBe(false);
      expect(
        isValidTransition(OrderStatus.DIBATALKAN, OrderStatus.DIPROSES, {
          pulihkan: true,
        })
      ).toBe(true);
    });
  });

  describe("generateOrderNumber", () => {
    it("menghasilkan format RNS-YYMMDD-XXXX tanpa karakter ambigu", () => {
      const num = generateOrderNumber();
      expect(num).toMatch(/^RNS-\d{6}-[2-9A-HJ-NP-Z]{4}$/);
      // Memastikan tidak mengandung 0, O, 1, I pada bagian acak
      const randomPart = num.split("-")[2];
      expect(randomPart).not.toMatch(/[01OI]/);
    });
  });
});
