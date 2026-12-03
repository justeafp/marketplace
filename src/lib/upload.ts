import { randomUUID } from "crypto";
import fs from "node:fs";
import path from "node:path";

const UPLOAD_DIR = path.join(process.cwd(), "uploads");

export type JenisFoto = "jpg" | "png" | "webp";

const TANDA_MULAI: Record<JenisFoto, number[]> = {
  jpg: [0xff, 0xd8, 0xff],
  png: [0x89, 0x50, 0x4e, 0x47],
  webp: [0x52, 0x49, 0x46, 0x46], // RIFF; harus diikuti "WEBP" di offset 8
};

export const UKURAN_MAKS = 2 * 1024 * 1024; // 2 MB

/**
 * Validasi byte awal file sebagai gambar (JPEG/PNG/WEBP).
 * Tidak boleh percaya mime/ekstensi dari client.
 * @returns jenis foto atau null jika bukan gambar.
 */
export function deteksiJenisFoto(bytes: Buffer): JenisFoto | null {
  if (bytes.length < 12) return null;
  // JPEG
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "jpg";
  // PNG
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return "png";
  // WEBP: RIFF????WEBP
  if (
    bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
    bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50
  ) return "webp";
  return null;
}

/**
 * Nama file aman: crypto.randomUUID + ekstensi hasil deteksi byte.
 * Cocok dengan pola ^[a-z0-9-]+\.(jpg|png|webp)$.
 */
export function buatNamaFoto(jenis: JenisFoto): string {
  return `${randomUUID()}.${jenis}`;
}

/**
 * Simpan buffer foto ke uploads/ dan return nama file.
 * Gagal: bukan gambar, > 2 MB.
 */
export async function simpanFoto(bytes: Buffer, namaOverride?: string): Promise<{ nama: string; jenis: JenisFoto }> {
  const jenis = deteksiJenisFoto(bytes);
  if (!jenis) throw new Error("File bukan gambar yang valid (jpg/png/webp).");
  if (bytes.length > UKURAN_MAKS) throw new Error("Ukuran foto melebihi 2 MB.");

  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  const nama = namaOverride ?? buatNamaFoto(jenis);
  // Tolak nama di luar pola aman
  if (!/^[a-z0-9-]+\.(jpg|png|webp)$/.test(nama)) {
    throw new Error("Nama file tidak valid.");
  }
  fs.writeFileSync(path.join(UPLOAD_DIR, nama), bytes);
  return { nama, jenis };
}

/** Hapus file foto di uploads/ (aman jika tidak ada). */
export function hapusFoto(nama: string): void {
  if (!/^[a-z0-9-]+\.(jpg|png|webp)$/.test(nama)) return;
  try {
    fs.unlinkSync(path.join(UPLOAD_DIR, nama));
  } catch {
    /* sudah hilang */
  }
}

export function contentJenisFoto(jenis: JenisFoto): string {
  switch (jenis) {
    case "jpg": return "image/jpeg";
    case "png": return "image/png";
    case "webp": return "image/webp";
  }
}
