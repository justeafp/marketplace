"use client";

import * as React from "react";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { Search, Navigation, MapPin } from "lucide-react";
import { notify } from "@/lib/notify";

interface PetaLokasiProps {
  initialLat?: number | null;
  initialLng?: number | null;
  initialSearchText?: string;
  onKoordinatChange: (lat: number, lng: number) => void;
  onAddressSelect?: (alamat: {
    road?: string;
    subdistrict?: string;
    district?: string;
    city?: string;
    postcode?: string;
  }) => void;
}

const SURABAYA_CENTER = { lat: -7.2575, lng: 112.7521 };

/**
 * Handler Enter untuk kolom cari alamat. Dipisahkan sebagai fungsi murni
 * agar bisa diuji: Enter memanggil preventDefault sehingga browser TIDAK
 * memicu submit pada form induk (PetaLokasi dirender di dalam form modal),
 * lalu menjalankan pencarian.
 */
export function tanganiEnterPencarian(
  e: { key: string; preventDefault: () => void },
  onCari: () => void
) {
  if (e.key === "Enter") {
    e.preventDefault();
    onCari();
  }
}

export default function PetaLokasi({
  initialLat,
  initialLng,
  initialSearchText = "",
  onKoordinatChange,
  onAddressSelect,
}: PetaLokasiProps) {
  const mapContainerRef = React.useRef<HTMLDivElement>(null);
  const mapInstanceRef = React.useRef<L.Map | null>(null);

  const [searchQuery, setSearchQuery] = React.useState(initialSearchText);
  const [searchResults, setSearchResults] = React.useState<Array<{
    displayName: string;
    lat: number;
    lng: number;
    road?: string;
    subdistrict?: string;
    district?: string;
    city?: string;
    postcode?: string;
  }>>([]);
  const [isSearching, setIsSearching] = React.useState(false);
  const [geoLoading, setGeoLoading] = React.useState(false);

  // Inisialisasi Leaflet Map
  React.useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const startLat = initialLat ?? SURABAYA_CENTER.lat;
    const startLng = initialLng ?? SURABAYA_CENTER.lng;
    const startZoom = initialLat && initialLng ? 17 : 12;

    const map = L.map(mapContainerRef.current, {
      center: [startLat, startLng],
      zoom: startZoom,
      scrollWheelZoom: false, // Sesuai aturan: scrollWheelZoom nonaktif
      zoomControl: true,
    });

    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap contributors</a>',
    }).addTo(map);

    mapInstanceRef.current = map;

    // Saat peta dipindah / digeser (moveend)
    map.on("moveend", () => {
      const center = map.getCenter();
      onKoordinatChange(center.lat, center.lng);
    });

    // Panggil koordinat awal sekali
    onKoordinatChange(startLat, startLng);

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  // Handler Cari Alamat (Hanya saat klik atau Enter, TANPA autocomplete)
  const handleSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const q = searchQuery.trim();
    if (q.length < 3) return;

    setIsSearching(true);
    try {
      const res = await fetch(`/api/lokasi/cari?q=${encodeURIComponent(q)}`);
      if (res.ok) {
        const json = await res.json();
        setSearchResults(json.data || []);
      } else {
        setSearchResults([]);
      }
    } catch {
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  };

  const handleSelectResult = (item: typeof searchResults[0]) => {
    if (mapInstanceRef.current) {
      mapInstanceRef.current.setView([item.lat, item.lng], 17);
    }
    setSearchResults([]);
    if (onAddressSelect) {
      onAddressSelect({
        road: item.road,
        subdistrict: item.subdistrict,
        district: item.district,
        city: item.city,
        postcode: item.postcode,
      });
    }
  };

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) {
      notify.peringatan("Peramban Anda tidak mendukung penentuan lokasi otomatis.");
      return;
    }
    setGeoLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGeoLoading(false);
        const { latitude, longitude } = pos.coords;
        if (mapInstanceRef.current) {
          mapInstanceRef.current.setView([latitude, longitude], 17);
        }
      },
      (err) => {
        setGeoLoading(false);
        if (err.code === 1) {
          notify.peringatan("Izin lokasi ditolak. Silakan geser peta secara manual ke titik Anda.");
        } else {
          notify.peringatan("Gagal membaca lokasi. Pastikan GPS aktif dan coba lagi.");
        }
      },
      { timeout: 10000, enableHighAccuracy: true }
    );
  };

  return (
    <div className="space-y-3">
      {/* Kolom Cari & Tombol Lokasi Saya */}
      <div className="space-y-2">
        {/* Kolom cari memakai <div> (bukan <form>) karena komponen ini
            dirender di dalam form AlamatFormModal; form bersarang tidak valid.
            Enter di input tetap memicu pencarian lewat onKeyDown. */}
        <div className="flex gap-2">
          <div className="relative flex-1">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => tanganiEnterPencarian(e, () => handleSearch())}
              placeholder="Cari jalan, kelurahan, atau tempat..."
              className="w-full h-11 px-3 bg-surface border border-line rounded-lg text-body text-fg placeholder:text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            />
          </div>
          <button
            type="button"
            onClick={() => handleSearch()}
            disabled={isSearching}
            className="h-11 px-4 bg-primary text-primary-fg font-medium text-caption rounded-lg hover:opacity-90 disabled:opacity-50 flex items-center gap-1.5 shrink-0"
          >
            <Search className="w-4 h-4" />
            <span>{isSearching ? "Mencari..." : "Cari"}</span>
          </button>
          <button
            type="button"
            onClick={handleUseMyLocation}
            disabled={geoLoading}
            title="Gunakan lokasi saya"
            className="h-11 px-3 bg-surface border border-line text-fg rounded-lg hover:bg-surface-2 disabled:opacity-50 flex items-center justify-center shrink-0"
          >
            <Navigation className={`w-4 h-4 ${geoLoading ? "animate-spin text-primary" : ""}`} />
          </button>
        </div>

        {/* Hasil Pencarian (Maks 5) */}
        {searchResults.length > 0 && (
          <ul className="bg-surface border border-line rounded-lg divide-y divide-line shadow-sm overflow-hidden z-20">
            {searchResults.map((r, idx) => (
              <li key={idx}>
                <button
                  type="button"
                  onClick={() => handleSelectResult(r)}
                  className="w-full text-left px-3 py-2.5 text-caption hover:bg-surface-2 transition-colors flex items-start gap-2 text-fg"
                >
                  <MapPin className="w-4 h-4 text-primary shrink-0 mt-0.5" />
                  <span className="line-clamp-2">{r.displayName}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Kontainer Peta dengan Pin Tengah Tetap */}
      <div className="relative w-full rounded-xl overflow-hidden border border-line bg-surface-2">
        <div
          ref={mapContainerRef}
          className="w-full h-[280px] sm:h-[360px] z-10"
        />

        {/* Pin Tetap di Tengah Peta (CSS Absolute, pointer-events none) */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-20">
          <div className="-translate-y-1/2 flex flex-col items-center">
            <svg
              className="w-8 h-8 text-primary drop-shadow-md"
              viewBox="0 0 24 24"
              fill="currentColor"
            >
              <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" />
            </svg>
            <div className="w-2.5 h-1 bg-scrim/30 rounded-full blur-[1px] mt-0.5" />
          </div>
        </div>
      </div>
    </div>
  );
}
