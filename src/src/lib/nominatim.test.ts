import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { cariAlamatNominatim } from "./nominatim";

// Mock server-only
vi.mock("server-only", () => ({}));

describe("Nominatim API & Cache & Rate Limiting", () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = {
      ...originalEnv,
      APP_USER_AGENT: "rensth-test/1.0 (test@rensth.local)",
      NOMINATIM_URL: "https://nominatim.openstreetmap.org",
    };
  });

  afterEach(() => {
    process.env = originalEnv;
    vi.restoreAllMocks();
  });

  it("melempar galat jika APP_USER_AGENT kosong", async () => {
    delete process.env.APP_USER_AGENT;
    await expect(cariAlamatNominatim("Jl. Pemuda Surabaya")).rejects.toThrow(
      "APP_USER_AGENT belum diatur"
    );
  });

  it("header User-Agent selalu dikirim pada request", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => [],
    });
    vi.stubGlobal("fetch", fetchMock);

    await cariAlamatNominatim("Jl. Sudirman Surabaya");
    expect(fetchMock).toHaveBeenCalled();
    const headers = fetchMock.mock.calls[0][1].headers;
    expect(headers["User-Agent"]).toBe("rensth-test/1.0 (test@rensth.local)");
  });

  it("galat 429 atau 403 mengembalikan array kosong tanpa crash", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      status: 429,
      json: async () => ({ error: "Too many requests" }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const hasil = await cariAlamatNominatim("Kueri 429 Test");
    expect(hasil).toEqual([]);
  });

  it("cache hit tidak memanggil fetch dua kali untuk kueri yang sama", async () => {
    const mockData = [
      {
        place_id: 1,
        lat: "-7.2575",
        lon: "112.7521",
        display_name: "Surabaya, Jawa Timur",
        address: { road: "Jl. Pahlawan", city: "Surabaya" },
      },
    ];

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => mockData,
    });
    vi.stubGlobal("fetch", fetchMock);

    const kueriUnik = `kueri_cache_${Date.now()}`;
    const call1 = await cariAlamatNominatim(kueriUnik);
    expect(call1.length).toBe(1);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const call2 = await cariAlamatNominatim(kueriUnik);
    expect(call2.length).toBe(1);
    expect(fetchMock).toHaveBeenCalledTimes(1); // tidak bertambah karena cache hit
  });
});
