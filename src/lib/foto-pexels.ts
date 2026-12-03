import "server-only";

import { prisma } from "@/lib/prisma";
import { simpanFoto, deteksiJenisFoto, UKURAN_MAKS } from "@/lib/upload";
import { bersihkanNamaProduk, terjemahkanKueri } from "@/lib/kamus-foto";

export interface PexelsPhotoResult {
  id: number;
  photographer: string;
  photographerUrl: string;
  url: string;
  previewUrl: string;
}

interface CacheEntry {
  data: PexelsPhotoResult[];
  timestamp: number;
}

const memoryCache = new Map<string, CacheEntry>();
const CACHE_TTL_MS = 60 * 60 * 1000; // 1 jam

/**
 * Validasi URL gambar Pexels:
 * Wajib HTTPS dan host harus persis images.pexels.com.
 * Menolak http, evil.com, pexels.com.evil.com, images.pexels.com.evil.com, dsb.
 */
export function validasiUrlPexels(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "https:") return false;
    if (parsed.hostname !== "images.pexels.com") return false;
    return true;
  } catch {
    return false;
  }
}

/**
 * Membentuk kueri pencarian berdasarkan kataKunciFoto atau nama produk.
 */
export function pembentukKueri(
  kataKunciFoto?: string | null,
  namaProduk?: string
): string {
  if (kataKunciFoto && kataKunciFoto.trim().length > 0) {
    return kataKunciFoto.trim().slice(0, 60);
  }
  if (namaProduk) {
    return bersihkanNamaProduk(namaProduk);
  }
  return "";
}

/**
 * Mencari foto di Pexels API dengan cache memori 1 jam.
 * Jika hasil < 3, otomatis mencari terjemahan bahasa Inggris dari kamus.
 */
export async function cariFoto(kueri: string): Promise<PexelsPhotoResult[]> {
  const apiKey = process.env.PEXELS_API_KEY;
  if (!apiKey || apiKey.trim() === "") {
    return [];
  }

  const cleanQuery = kueri.trim();
  if (!cleanQuery) return [];

  const cacheKey = cleanQuery.toLowerCase();
  const cached = memoryCache.get(cacheKey);
  const now = Date.now();
  if (cached && now - cached.timestamp < CACHE_TTL_MS) {
    return cached.data;
  }

  async function fetchPexels(q: string): Promise<PexelsPhotoResult[]> {
    try {
      const url = `https://api.pexels.com/v1/search?query=${encodeURIComponent(q)}&per_page=9&orientation=square`;
      const res = await fetch(url, {
        headers: {
          Authorization: apiKey!,
        },
        signal: AbortSignal.timeout(10000),
      });

      if (!res.ok) return [];

      const data = await res.json();
      if (!data.photos || !Array.isArray(data.photos)) return [];

      return data.photos.map((p: {
        id: number;
        photographer: string;
        photographer_url: string;
        url: string;
        src?: { medium?: string; small?: string; tiny?: string; large?: string };
      }) => ({
        id: p.id,
        photographer: p.photographer || "Fotografer Pexels",
        photographerUrl: p.photographer_url || "https://www.pexels.com",
        url: p.url,
        previewUrl: p.src?.medium || p.src?.small || p.src?.tiny || p.src?.large || "",
      }));
    } catch {
      return [];
    }
  }

  let hasil = await fetchPexels(cleanQuery);

  // Jika hasil < 3, gunakan terjemahan dari kamus Indonesia -> Inggris
  if (hasil.length < 3) {
    const terjemahan = terjemahkanKueri(cleanQuery);
    if (terjemahan.toLowerCase() !== cleanQuery.toLowerCase()) {
      const hasilTerjemahan = await fetchPexels(terjemahan);
      if (hasilTerjemahan.length > 0) {
        // Gabungkan hasil unik berdasarkan id
        const ids = new Set(hasil.map((h) => h.id));
        for (const item of hasilTerjemahan) {
          if (!ids.has(item.id)) {
            hasil.push(item);
            ids.add(item.id);
          }
        }
      }
    }
  }

  memoryCache.set(cacheKey, { data: hasil, timestamp: now });
  return hasil;
}

/**
 * Mengambil detail foto dari Pexels, mengunduh file gambar dengan validasi ketat,
 * menyimpannya secara lokal via src/lib/upload.ts, dan mencatatnya ke database.
 */
export async function simpanFotoPexels(
  produkId: string,
  pexelsId: number,
  opsi?: { perluDicek?: boolean }
) {
  const apiKey = process.env.PEXELS_API_KEY;
  if (!apiKey || apiKey.trim() === "") {
    throw new Error("PEXELS_API_KEY tidak dikonfigurasi.");
  }

  // 1. Ambil detail foto dari Pexels
  const detailRes = await fetch(`https://api.pexels.com/v1/photos/${pexelsId}`, {
    headers: {
      Authorization: apiKey,
    },
    signal: AbortSignal.timeout(10000),
  });

  if (!detailRes.ok) {
    throw new Error(`Gagal mengambil detail foto dari Pexels (status ${detailRes.status}).`);
  }

  const detail = await detailRes.json();
  const downloadUrl =
    detail.src?.large || detail.src?.medium || detail.src?.original;

  if (!downloadUrl) {
    throw new Error("URL gambar Pexels tidak ditemukan.");
  }

  // 2. Validasi URL: wajib https dan host persis images.pexels.com
  if (!validasiUrlPexels(downloadUrl)) {
    throw new Error("Host gambar tidak valid atau tidak diizinkan.");
  }

  // 3. Unduh gambar: redirect ditolak, timeout 10 detik
  const imgRes = await fetch(downloadUrl, {
    redirect: "error",
    signal: AbortSignal.timeout(10000),
  });

  if (!imgRes.ok) {
    throw new Error("Gagal mengunduh berkas gambar dari Pexels.");
  }

  const arrayBuffer = await imgRes.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  // 4. Validasi ukuran dan byte awal
  if (buffer.length > UKURAN_MAKS) {
    throw new Error("Ukuran foto melebihi batas 2 MB.");
  }

  const jenis = deteksiJenisFoto(buffer);
  if (!jenis) {
    throw new Error("Berkas yang diunduh bukan gambar valid (JPEG/PNG/WEBP).");
  }

  // 5. Simpan berkas ke disk lokal (uploads/)
  const { nama } = await simpanFoto(buffer);
  const localUrl = `/uploads/${nama}`;

  // 6. Tulis ke database dalam satu operasi singkat
  const count = await prisma.productPhoto.count({
    where: { productId: produkId },
  });
  const urutan = count + 1;

  const foto = await prisma.productPhoto.create({
    data: {
      productId: produkId,
      url: localUrl,
      urutan,
      sumber: "pexels",
      kreditNama: detail.photographer || "Pexels",
      kreditUrl: detail.photographer_url || "https://www.pexels.com",
      perluDicek: Boolean(opsi?.perluDicek),
    },
  });

  // Jika merupakan foto pertama atau produk belum punya foto utama, perbarui imageUrl produk
  const prod = await prisma.product.findUnique({
    where: { id: produkId },
    select: { imageUrl: true },
  });

  if (urutan === 1 || !prod?.imageUrl || prod.imageUrl === "/images/placeholder.svg") {
    await prisma.product.update({
      where: { id: produkId },
      data: { imageUrl: localUrl },
    });
  }

  return foto;
}
