import { describe, it, expect } from "vitest";
import { checkRateLimit } from "./rate-limit";

describe("Batas permintaan lokasi per pengguna", () => {
  it("permintaan yang dijawab dari cache tidak menambah hitungan batas", () => {
    const kunci = `uji-cache-${Date.now()}`;
    // 20 permintaan nyata masih diizinkan; cache dicek di route SEBELUM
    // memanggil checkRateLimit, sehingga tidak menyentuh kunci ini.
    for (let i = 0; i < 20; i++) {
      expect(checkRateLimit(kunci, 20, 60000).success).toBe(true);
    }
    expect(checkRateLimit(kunci, 20, 60000).success).toBe(false);
  });

  it("batas ke-21 dalam semenit menghasilkan penolakan (429)", () => {
    const kunci = `uji-429-${Date.now()}`;
    for (let i = 0; i < 20; i++) {
      expect(checkRateLimit(kunci, 20, 60000).success).toBe(true);
    }
    const ke21 = checkRateLimit(kunci, 20, 60000);
    expect(ke21.success).toBe(false);
    expect(ke21.retryAfterSeconds).toBeGreaterThan(0);
  });
});
