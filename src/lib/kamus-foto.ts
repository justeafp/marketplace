export const KAMUS_FOTO: Record<string, string> = {
  bayam: "spinach",
  kangkung: "water spinach",
  sawi: "mustard greens",
  caisim: "choy sum",
  pakcoy: "bok choy",
  selada: "lettuce",
  singkong: "cassava",
  katuk: "sweet leaf",
  kale: "kale",
  wortel: "carrot",
  kentang: "potato",
  tomat: "tomato",
  terong: "eggplant",
  jagung: "corn",
  labu: "chayote",
  buncis: "green beans",
  melon: "melon",
  mangga: "mango",
  nanas: "pineapple",
  pisang: "banana",
  semangka: "watermelon",
  alpukat: "avocado",
  jeruk: "orange",
  bawang: "onion",
  cabai: "chili",
  cabe: "chili",
  jahe: "ginger",
  kunyit: "turmeric",
  lengkuas: "galangal",
  kemiri: "candlenut",
  jamur: "mushroom",
  tempe: "tempeh",
  tahu: "tofu",
  beras: "rice",
  kacang: "beans",
  sereh: "lemongrass",
  kemangi: "basil",
  pandan: "pandan",
  seledri: "celery",
  kencur: "galangal",
  brokoli: "broccoli",
  timun: "cucumber",
  mentimun: "cucumber",
  pepaya: "papaya",
  kelapa: "coconut",
};

/**
 * Membersihkan nama produk dari kata satuan atau kata pengisi:
 * angka, gr, kg, ikat, pack, petik, segar, dsb.
 */
export function bersihkanNamaProduk(nama: string): string {
  return nama
    .replace(/\b\d+(\s*(gr|gram|kg|ons|ikat|pack|pcs|butir|buah|ml|l))?\b/gi, "")
    .replace(/\b(gr|gram|kg|ikat|pack|petik|segar|lokal|super|manis|muda|akar|bersih|kupas|potong)\b/gi, "")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Menerjemahkan kata kunci dari bahasa Indonesia ke Inggris menggunakan kamus.
 */
export function terjemahkanKueri(kueri: string): string {
  const kataList = kueri.toLowerCase().split(/\s+/);
  for (const kata of kataList) {
    if (KAMUS_FOTO[kata]) {
      return KAMUS_FOTO[kata];
    }
  }
  return kueri;
}
