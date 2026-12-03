export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatWIBDate(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: "Asia/Jakarta",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(d);
}

export function getTodayWIB(): { start: Date; end: Date } {
  const now = new Date();
  // Format current UTC time into WIB string representation: YYYY-MM-DD
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now); // e.g. "2026-11-24"

  const start = new Date(`${parts}T00:00:00.000+07:00`);
  const end = new Date(`${parts}T23:59:59.999+07:00`);
  return { start, end };
}

/** Nama isi paket: nama asli + satuan, paling banyak 3, sisanya "+N lainnya". */
export function formatIsiPaket(
  isi: Array<{ nama?: string; satuan?: string; quantity?: number; perPaket?: number }>
): string {
  const nama = isi.map((it) => {
    const n = it.nama?.trim() || "Isi paket";
    const s = it.satuan?.trim() || "";
    const q = it.perPaket ?? it.quantity ?? 1;
    const awalan = q > 1 ? `${q}x ` : "";
    return `${awalan}${n}${s ? ` ${s}` : ""}`;
  });
  if (nama.length === 0) return "";
  const tampil = nama.slice(0, 3).join(", ");
  const sisa = nama.length - 3;
  return sisa > 0 ? `${tampil} +${sisa} lainnya` : tampil;
}

