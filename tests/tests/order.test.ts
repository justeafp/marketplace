import { describe, it, expect } from "vitest";
import {
  buatLinkWa,
  isValidTransition,
  generateOrderNumber,
  OrderStatus,
} from "../src/lib/order";

describe("Fungsi Inti Pesanan & WhatsApp (Tanpa Database)", () => {
  describe("buatLinkWa", () => {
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
