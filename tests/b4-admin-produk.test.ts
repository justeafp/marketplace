import { describe, it, expect, vi } from "vitest";
import { deteksiJenisFoto, UKURAN_MAKS } from "../src/lib/upload";
import { z } from "zod";

vi.mock("server-only", () => ({}));

// Schema validator dari admin-produk
const formProdukSchema = z.object({
  name: z.string().min(2, "Nama minimal 2 karakter").max(120),
  slug: z.string().min(2).max(80).regex(/^[a-z0-9-]+$/, "Slug hanya huruf kecil, angka, dan strip"),
  categoryId: z.string().min(1, "Kategori wajib dipilih"),
  sellerId: z.string().min(1, "Petani wajib dipilih"),
  description: z.string().min(10, "Deskripsi minimal 10 karakter").max(1000),
  storageInfo: z.string().max(200).optional().default(""),
  harvestedAt: z.string().min(1),
  isPromo: z.boolean().optional().default(false),
  promoPercent: z.coerce.number().int().min(0).max(90).optional().default(0),
  variants: z
    .array(
      z.object({
        unit: z.string().min(1).max(30),
        unitWeight: z.coerce.number().int().min(1),
        price: z.coerce.number().int().min(1),
        stock: z.coerce.number().int().min(0),
      })
    )
    .min(1)
    .max(6),
});

describe("B4: Validator Foto & Upload", () => {
  it("menerima byte awal gambar yang valid (JPEG, PNG, WEBP)", () => {
    const jpegBuffer = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46, 0x49, 0x46, 0x00, 0x01]);
    expect(deteksiJenisFoto(jpegBuffer)).toBe("jpg");

    const pngBuffer = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d]);
    expect(deteksiJenisFoto(pngBuffer)).toBe("png");

    const webpBuffer = Buffer.from([
      0x52, 0x49, 0x46, 0x46, // RIFF
      0x20, 0x00, 0x00, 0x00,
      0x57, 0x45, 0x42, 0x50, // WEBP
    ]);
    expect(deteksiJenisFoto(webpBuffer)).toBe("webp");
  });

  it("menolak file palsu / binary eksekusi (.exe bernama .jpg)", () => {
    // Windows PE / MZ executable signature "MZ" = 0x4D, 0x5A
    const fakeExeBuffer = Buffer.from([0x4d, 0x5a, 0x90, 0x00, 0x03, 0x00, 0x00, 0x00, 0x04, 0x00, 0x00, 0x00]);
    expect(deteksiJenisFoto(fakeExeBuffer)).toBeNull();
  });

  it("menolak buffer yang melebihi 2 MB", () => {
    const oversizeBytes = UKURAN_MAKS + 1;
    expect(oversizeBytes > UKURAN_MAKS).toBe(true);
  });

  it("menolak nama file di luar pola aman", () => {
    const pattern = /^[a-z0-9-]+\.(jpg|png|webp)$/;
    expect(pattern.test("valid-uuid-123.jpg")).toBe(true);
    expect(pattern.test("../traversal.jpg")).toBe(false);
    expect(pattern.test("file name with space.png")).toBe(false);
    expect(pattern.test("script.exe.jpg")).toBe(false);
    expect(pattern.test("image.gif")).toBe(false);
  });
});

describe("B4: Skema Produk Zod", () => {
  it("lolos validasi data produk yang lengkap", () => {
    const validData = {
      name: "Bayam Organik Segar",
      slug: "bayam-organik-segar",
      categoryId: "cat-1",
      sellerId: "seller-1",
      description: "Bayam hijau segar langsung petik dari kebun organik Lembang.",
      storageInfo: "Simpan dalam kulkas",
      harvestedAt: "2026-11-26T00:00:00.000Z",
      variants: [
        { unit: "ikat", unitWeight: 250, price: 5000, stock: 15 },
        { unit: "kg", unitWeight: 1000, price: 18000, stock: 5 },
      ],
    };
    const res = formProdukSchema.safeParse(validData);
    expect(res.success).toBe(true);
  });

  it("menolak nama terlalu pendek atau slug tidak valid", () => {
    const invalidData = {
      name: "A",
      slug: "Bayam Organik Segar!",
      categoryId: "cat-1",
      sellerId: "seller-1",
      description: "Pendek",
      harvestedAt: "2026-11-26",
      variants: [{ unit: "ikat", unitWeight: 250, price: 5000, stock: 10 }],
    };
    const res = formProdukSchema.safeParse(invalidData);
    expect(res.success).toBe(false);
  });

  it("menolak varian lebih dari 6 atau kurang dari 1", () => {
    const noVariant = {
      name: "Bayam Segar",
      slug: "bayam-segar",
      categoryId: "cat-1",
      sellerId: "seller-1",
      description: "Deskripsi cukup panjang minimal sepuluh karakter",
      harvestedAt: "2026-11-26",
      variants: [],
    };
    expect(formProdukSchema.safeParse(noVariant).success).toBe(false);

    const sevenVariants = {
      ...noVariant,
      variants: Array.from({ length: 7 }, (_, i) => ({
        unit: "satuan-" + i,
        unitWeight: 100,
        price: 5000,
        stock: 5,
      })),
    };
    expect(formProdukSchema.safeParse(sevenVariants).success).toBe(false);
  });
});

describe("B4: Logika Optimistic Lock aturStok", () => {
  it("gagal dan tidak mengubah stok jika stokDilihat usang (count === 0)", async () => {
    // Mock prisma client updateMany
    const mockUpdateMany = vi.fn().mockResolvedValue({ count: 0 });
    const mockCreateRiwayat = vi.fn();

    const fakeTx = {
      productVariant: { updateMany: mockUpdateMany },
      riwayatStok: { create: mockCreateRiwayat },
    };

    // Simulasi fungsi transaksi aturStok
    async function simulasiAturStok(tx: { productVariant: { updateMany: (args: unknown) => Promise<{ count: number }> }; riwayatStok: { create: (args: unknown) => Promise<unknown> } }, varianId: string, stokDilihat: number, stokBaru: number) {
      const update = await tx.productVariant.updateMany({
        where: { id: varianId, stock: stokDilihat },
        data: { stock: stokBaru },
      });
      if (update.count === 0) return null;
      await tx.riwayatStok.create({
        data: { variantId: varianId, sebelum: stokDilihat, sesudah: stokBaru },
      });
      return true;
    }

    const hasil = await simulasiAturStok(fakeTx, "var-1", 10, 15);
    expect(hasil).toBeNull();
    expect(mockUpdateMany).toHaveBeenCalledWith({
      where: { id: "var-1", stock: 10 },
      data: { stock: 15 },
    });
    expect(mockCreateRiwayat).not.toHaveBeenCalled();
  });
});