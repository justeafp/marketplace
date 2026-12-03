import "server-only";

interface CacheEntry {
  data: unknown;
  expiresAt: number;
}

// In-memory cache 24 jam, maksimal 500 entri
const cache = new Map<string, CacheEntry>();
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const MAX_CACHE_ENTRIES = 500;

// Throttle global: minimal 1000ms antar panggilan keluar ke Nominatim
let lastRequestTime = 0;

function setCache(key: string, data: unknown) {
  if (cache.size >= MAX_CACHE_ENTRIES) {
    const firstKey = cache.keys().next().value;
    if (firstKey) cache.delete(firstKey);
  }
  cache.set(key, { data, expiresAt: Date.now() + CACHE_TTL_MS });
}

function getCache<T>(key: string): T | null {
  const item = cache.get(key);
  if (!item) return null;
  if (Date.now() > item.expiresAt) {
    cache.delete(key);
    return null;
  }
  return item.data as T;
}

async function tungguGiliran(): Promise<void> {
  const now = Date.now();
  const selisih = now - lastRequestTime;
  if (selisih < 1000) {
    const delay = 1000 - selisih;
    lastRequestTime = now + delay;
    await new Promise((res) => setTimeout(res, delay));
  } else {
    lastRequestTime = now;
  }
}

/**
 * Periksa cache reverse geocoding TANPA memanggil Nominatim.
 * Dipakai route API untuk menjawab dari cache tanpa menambah hitungan
 * rate limit per pengguna (koordinat dibulatkan 4 desimal, sama dengan
 * kunci cache di cariBalikKoordinat).
 */
export function periksaCacheBalik(lat: number, lng: number): HasilCariAlamat | null {
  const roundedLat = parseFloat(lat.toFixed(4));
  const roundedLng = parseFloat(lng.toFixed(4));
  return getCache<HasilCariAlamat>(`reverse:${roundedLat},${roundedLng}`);
}

/**
 * Periksa cache pencarian alamat TANPA memanggil Nominatim.
 * Dipakai route API untuk menjawab dari cache tanpa menambah hitungan
 * rate limit per pengguna (kueri dinormalkan sama seperti di cariAlamatNominatim).
 */
export function periksaCacheCari(kueri: string): HasilCariAlamat[] | null {
  const q = kueri.trim().toLowerCase();
  if (q.length < 3 || q.length > 100) return null;
  return getCache<HasilCariAlamat[]>(`search:${q}`);
}

export interface NominatimPlace {
  place_id: number;
  lat: string;
  lon: string;
  display_name: string;
  address?: {
    road?: string;
    suburb?: string;
    village?: string;
    neighbourhood?: string;
    city_district?: string;
    district?: string;
    city?: string;
    town?: string;
    state?: string;
    postcode?: string;
    country?: string;
  };
}

export interface HasilCariAlamat {
  displayName: string;
  lat: number;
  lng: number;
  road?: string;
  subdistrict?: string;
  district?: string;
  city?: string;
  postcode?: string;
}

/**
 * Memanggil Nominatim Search API dengan bias Surabaya dan filter countrycodes=id
 */
export async function cariAlamatNominatim(kueri: string): Promise<HasilCariAlamat[]> {
  const q = kueri.trim().toLowerCase();
  if (q.length < 3 || q.length > 100) return [];

  const cacheKey = `search:${q}`;
  const cached = getCache<HasilCariAlamat[]>(cacheKey);
  if (cached) return cached;

  const userAgent = process.env.APP_USER_AGENT;
  if (!userAgent || !userAgent.trim()) {
    throw new Error("APP_USER_AGENT belum diatur di file .env");
  }

  const baseUrl = process.env.NOMINATIM_URL || "https://nominatim.openstreetmap.org";

  await tungguGiliran();

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 8000);

  try {
    const url = new URL(`${baseUrl}/search`);
    url.searchParams.set("q", q);
    url.searchParams.set("format", "json");
    url.searchParams.set("addressdetails", "1");
    url.searchParams.set("limit", "5");
    url.searchParams.set("countrycodes", "id");
    url.searchParams.set("accept-language", "id");
    // Viewbox bias Surabaya: minLng, minLat, maxLng, maxLat
    url.searchParams.set("viewbox", "112.55,-7.40,112.95,-7.15");

    const res = await fetch(url.toString(), {
      signal: controller.signal,
      headers: {
        "User-Agent": userAgent,
        Accept: "application/json",
      },
    });

    clearTimeout(timeoutId);

    if (res.status === 403 || res.status === 429 || !res.ok) {
      return [];
    }

    const items = (await res.json()) as NominatimPlace[];
    const hasil: HasilCariAlamat[] = items.map((it) => ({
      displayName: it.display_name,
      lat: parseFloat(it.lat),
      lng: parseFloat(it.lon),
      road: it.address?.road,
      subdistrict: it.address?.suburb || it.address?.village || it.address?.neighbourhood,
      district: it.address?.city_district || it.address?.district,
      city: it.address?.city || it.address?.town,
      postcode: it.address?.postcode,
    }));

    setCache(cacheKey, hasil);
    return hasil;
  } catch {
    clearTimeout(timeoutId);
    return [];
  }
}

/**
 * Reverse Geocoding: Koordinat dibulatkan 4 desimal untuk caching
 */
export async function cariBalikKoordinat(lat: number, lng: number): Promise<HasilCariAlamat | null> {
  const roundedLat = parseFloat(lat.toFixed(4));
  const roundedLng = parseFloat(lng.toFixed(4));

  const cacheKey = `reverse:${roundedLat},${roundedLng}`;
  const cached = getCache<HasilCariAlamat>(cacheKey);
  if (cached) return cached;

  const userAgent = process.env.APP_USER_AGENT;
  if (!userAgent || !userAgent.trim()) {
    throw new Error("APP_USER_AGENT belum diatur di file .env");
  }

  const baseUrl = process.env.NOMINATIM_URL || "https://nominatim.openstreetmap.org";

  await tungguGiliran();

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 8000);

  try {
    const url = new URL(`${baseUrl}/reverse`);
    url.searchParams.set("lat", String(roundedLat));
    url.searchParams.set("lon", String(roundedLng));
    url.searchParams.set("format", "json");
    url.searchParams.set("addressdetails", "1");
    url.searchParams.set("accept-language", "id");

    const res = await fetch(url.toString(), {
      signal: controller.signal,
      headers: {
        "User-Agent": userAgent,
        Accept: "application/json",
      },
    });

    clearTimeout(timeoutId);

    if (res.status === 403 || res.status === 429 || !res.ok) {
      return null;
    }

    const it = (await res.json()) as NominatimPlace;
    if (!it || !it.lat || !it.lon) return null;

    const hasil: HasilCariAlamat = {
      displayName: it.display_name,
      lat: parseFloat(it.lat),
      lng: parseFloat(it.lon),
      road: it.address?.road,
      subdistrict: it.address?.suburb || it.address?.village || it.address?.neighbourhood,
      district: it.address?.city_district || it.address?.district,
      city: it.address?.city || it.address?.town,
      postcode: it.address?.postcode,
    };

    setCache(cacheKey, hasil);
    return hasil;
  } catch {
    clearTimeout(timeoutId);
    return null;
  }
}
