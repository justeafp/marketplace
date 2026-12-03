"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { X } from "lucide-react";
import { formatRupiah } from "@/lib/format";
import { notify } from "@/lib/notify";

// PetaLokasi dimuat dynamic dengan ssr: false
const PetaLokasi = dynamic(() => import("./PetaLokasi"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-[280px] sm:h-[360px] bg-surface-2 rounded-xl flex items-center justify-center text-caption text-muted animate-pulse">
      Memuat peta Leaflet...
    </div>
  ),
});

// Jarak garis lurus dalam meter antara dua titik (Haversine).
// Hanya filter gerak peta di client; perhitungan ongkir tetap di server.
function jarakMeters(latA: number, lngA: number, latB: number, lngB: number): number {
  const R = 6371000; // radius bumi dalam meter
  const dLat = ((latB - latA) * Math.PI) / 180;
  const dLng = ((lngB - lngA) * Math.PI) / 180;
  const la1 = (latA * Math.PI) / 180;
  const la2 = (latB * Math.PI) / 180;
  const sinDLat = Math.sin(dLat / 2);
  const sinDLng = Math.sin(dLng / 2);
  const a =
    sinDLat * sinDLat + Math.cos(la1) * Math.cos(la2) * sinDLng * sinDLng;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

interface AlamatFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  initialData?: {
    id?: string;
    recipient: string;
    phoneNumber: string;
    street: string;
    subdistrict?: string | null;
    district?: string | null;
    city?: string | null;
    postalCode?: string | null;
    benchmark?: string | null;
    latitude?: number | null;
    longitude?: number | null;
    isDefault?: boolean;
  } | null;
}

export function AlamatFormModal({
  isOpen,
  onClose,
  onSuccess,
  initialData,
}: AlamatFormModalProps) {
  const [recipient, setRecipient] = React.useState(initialData?.recipient || "");
  const [phone, setPhone] = React.useState(initialData?.phoneNumber || "");
  const [street, setStreet] = React.useState(initialData?.street || "");
  const [subdistrict, setSubdistrict] = React.useState(initialData?.subdistrict || "");
  const [district, setDistrict] = React.useState(initialData?.district || "");
  const [city, setCity] = React.useState(initialData?.city || "Surabaya");
  const [postalCode, setPostalCode] = React.useState(initialData?.postalCode || "");
  const [benchmark, setBenchmark] = React.useState(initialData?.benchmark || "");
  const [isDefault, setIsDefault] = React.useState(initialData?.isDefault ?? true);

  const [lat, setLat] = React.useState<number | null>(initialData?.latitude ?? null);
  const [lng, setLng] = React.useState<number | null>(initialData?.longitude ?? null);

  const [ongkirInfo, setOngkirInfo] = React.useState<{
    km: number;
    ongkir: number;
    dalamJangkauan: boolean;
  } | null>(null);
  const [isCalculating, setIsCalculating] = React.useState(false);
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  // Titik terakhir yang benar-benar diminta reverse geocode (ambang 30 meter)
  const lastRequestedRef = React.useRef<{ lat: number; lng: number } | null>(null);
  // Capaian terakhir notifikasi 429 agar tidak diulang selama 30 detik
  const lastRateLimitNotifyRef = React.useRef(0);

  // Debounce hitung ongkir saat koordinat lat/lng berubah (400 ms)
  React.useEffect(() => {
    const timer = setTimeout(async () => {
      if (lat === null || lng === null) {
        setOngkirInfo(null);
        return;
      }

      setIsCalculating(true);
      try {
        const res = await fetch("/api/lokasi/ongkir", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ lat, lng }),
        });
        if (res.ok) {
          const json = await res.json();
          setOngkirInfo({
            km: json.km,
            ongkir: json.ongkir,
            dalamJangkauan: json.dalamJangkauan,
          });
        } else {
          setOngkirInfo(null);
        }
      } catch {
        setOngkirInfo(null);
      } finally {
        setIsCalculating(false);
      }
    }, 400);

    return () => clearTimeout(timer);
  }, [lat, lng]);

  // Reverse geocoding: hanya setelah peta diam 1500 ms DAN titik bergeser
  // lebih dari 30 meter dari titik terakhir yang diminta, agar menggeser
  // peta berkali-kali tidak memicu 429 dari /api/lokasi/balik.
  React.useEffect(() => {
    if (lat === null || lng === null) return;

    const timer = setTimeout(async () => {
      const last = lastRequestedRef.current;
      if (last) {
        const jarak = jarakMeters(last.lat, last.lng, lat, lng);
        if (jarak <= 30) return;
      }
      lastRequestedRef.current = { lat, lng };

      try {
        const res = await fetch(`/api/lokasi/balik?lat=${lat}&lng=${lng}`);
        if (res.status === 429) {
          // Satu notifikasi saja per 30 detik; form tetap bisa disimpan.
          const now = Date.now();
          if (now - lastRateLimitNotifyRef.current > 30000) {
            lastRateLimitNotifyRef.current = now;
            notify.peringatan(
              "Terlalu banyak pencarian. Tunggu sebentar, atau isi alamat manual. Ongkir tetap dihitung dari titik peta."
            );
          }
          return;
        }
        if (res.ok) {
          const json = await res.json();
          const d = json.data;
          if (d) {
            // Hanya isi kolom yang masih kosong
            if (!street && d.road) setStreet(d.road);
            if (!subdistrict && d.subdistrict) setSubdistrict(d.subdistrict);
            if (!district && d.district) setDistrict(d.district);
            if (!city && d.city) setCity(d.city);
            if (!postalCode && d.postcode) setPostalCode(d.postcode);
          }
        }
      } catch {
        notify.peringatan(
          "Pencarian alamat sedang tidak tersedia. Geser peta ke titik rumahmu lalu isi alamat secara manual."
        );
      }
    }, 1500);

    return () => clearTimeout(timer);
  }, [lat, lng]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (lat === null || lng === null) {
      notify.galat("Titik lokasi pada peta wajib ditentukan.");
      return;
    }
    if (ongkirInfo && !ongkirInfo.dalamJangkauan) {
      notify.galat("Titik ini di luar jangkauan pengiriman toko.");
      return;
    }

    setIsSubmitting(true);
    try {
      const { addAddressAction, updateAddressAction } = await import("@/app/actions/address");
      let res;
      if (initialData?.id) {
        res = await updateAddressAction(initialData.id, {
          recipient,
          phoneNumber: phone,
          street,
          subdistrict,
          district,
          city,
          postalCode,
          benchmark,
          latitude: lat,
          longitude: lng,
          isDefault,
        });
      } else {
        res = await addAddressAction({
          recipient,
          phoneNumber: phone,
          street,
          subdistrict,
          district,
          city,
          postalCode,
          benchmark,
          latitude: lat,
          longitude: lng,
          isDefault,
        });
      }

      if (res.success) {
        notify.sukses("Alamat pengiriman berhasil disimpan.");
        onSuccess();
        onClose();
      } else {
        notify.galat(res.message || "Gagal menyimpan alamat.");
      }
    } catch {
      notify.galat("Terjadi kesalahan saat menyimpan alamat.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-scrim/60 flex items-center justify-center p-3 sm:p-4 overflow-y-auto anim-masuk">
      <div className="bg-surface rounded-2xl border border-line w-full max-w-xl max-h-[92vh] flex flex-col overflow-hidden shadow-xl">
        {/* Header Modal */}
        <div className="p-4 border-b border-line flex items-center justify-between shrink-0">
          <h2 className="text-h2 text-fg">
            {initialData?.id ? "Ubah Titik & Alamat Pengiriman" : "Tambah Alamat Pengiriman Baru"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-lg flex items-center justify-center hover:bg-surface-2 text-muted hover:text-fg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Konten Form & Peta Scrollable */}
        <form onSubmit={handleSubmit} className="p-4 sm:p-6 overflow-y-auto space-y-5 flex-1">
          {/* Peta Lokasi */}
          <div className="space-y-2">
            <label className="text-caption font-semibold text-fg block">
              1. Tentukan Titik Pengiriman pada Peta (Wajib)
            </label>
            <p className="text-[12px] text-muted">
              Cari alamat atau geser peta agar pin tepat berada di atas atap/lokasi rumah Anda.
            </p>
            <PetaLokasi
              initialLat={lat}
              initialLng={lng}
              onKoordinatChange={(newLat, newLng) => {
                setLat(newLat);
                setLng(newLng);
              }}
              onAddressSelect={(alamat) => {
                if (alamat.road) setStreet(alamat.road);
                if (alamat.subdistrict) setSubdistrict(alamat.subdistrict);
                if (alamat.district) setDistrict(alamat.district);
                if (alamat.city) setCity(alamat.city);
                if (alamat.postcode) setPostalCode(alamat.postcode);
              }}
            />

            {/* Kotak Info Jarak & Ongkir */}
            {isCalculating && (
              <div className="p-3 bg-surface-2 rounded-xl text-caption text-muted animate-pulse">
                Menghitung jarak & tarif ongkir...
              </div>
            )}

            {!isCalculating && ongkirInfo && (
              <>
                {ongkirInfo.dalamJangkauan ? (
                  <div className="p-3 bg-primary-soft text-primary rounded-xl text-caption font-semibold flex items-center justify-between">
                    <span>Jarak ± {ongkirInfo.km} km</span>
                    <span>Ongkir {formatRupiah(ongkirInfo.ongkir)}</span>
                  </div>
                ) : (
                  <div className="p-3 bg-danger-soft text-danger rounded-xl text-caption font-medium">
                    Titik ini di luar jangkauan pengiriman (maks 20 km). Geser ke titik yang lebih dekat.
                  </div>
                )}
              </>
            )}
          </div>

          {/* Form Detail Kontak & Alamat */}
          <div className="space-y-3 pt-2 border-t border-line">
            <label className="text-caption font-semibold text-fg block">
              2. Data Penerima & Detail Alamat
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="text-caption text-muted block mb-1">Nama Penerima *</label>
                <input
                  type="text"
                  required
                  value={recipient}
                  onChange={(e) => setRecipient(e.target.value)}
                  placeholder="Contoh: Budi Santoso"
                  className="w-full h-11 px-3 bg-surface border border-line rounded-lg text-body text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                />
              </div>
              <div>
                <label className="text-caption text-muted block mb-1">Nomor WhatsApp *</label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="08xxxxxxxxxx"
                  className="w-full h-11 px-3 bg-surface border border-line rounded-lg text-body text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                />
              </div>
            </div>

            <div>
              <label className="text-caption text-muted block mb-1">
                Alamat Lengkap (Nama Jalan, No. Rumah, RT/RW) *
              </label>
              <textarea
                required
                rows={2}
                value={street}
                onChange={(e) => setStreet(e.target.value)}
                placeholder="Jl. Raya Darmo No. 12, RT 01/RW 03"
                className="w-full p-3 bg-surface border border-line rounded-lg text-body text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <div>
                <label className="text-[11px] text-muted block mb-1">Kelurahan</label>
                <input
                  type="text"
                  value={subdistrict}
                  onChange={(e) => setSubdistrict(e.target.value)}
                  placeholder="Kelurahan"
                  className="w-full h-10 px-2.5 bg-surface border border-line rounded-lg text-caption text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                />
              </div>
              <div>
                <label className="text-[11px] text-muted block mb-1">Kecamatan</label>
                <input
                  type="text"
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  placeholder="Kecamatan"
                  className="w-full h-10 px-2.5 bg-surface border border-line rounded-lg text-caption text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                />
              </div>
              <div>
                <label className="text-[11px] text-muted block mb-1">Kota</label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Kota"
                  className="w-full h-10 px-2.5 bg-surface border border-line rounded-lg text-caption text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                />
              </div>
              <div>
                <label className="text-[11px] text-muted block mb-1">Kode Pos</label>
                <input
                  type="text"
                  value={postalCode}
                  onChange={(e) => setPostalCode(e.target.value)}
                  placeholder="60xxx"
                  className="w-full h-10 px-2.5 bg-surface border border-line rounded-lg text-caption text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                />
              </div>
            </div>

            <div>
              <label className="text-caption text-muted block mb-1">
                Patokan / Catatan Kurir (Maks 140 karakter)
              </label>
              <input
                type="text"
                maxLength={140}
                value={benchmark}
                onChange={(e) => setBenchmark(e.target.value)}
                placeholder="Contoh: Pagar hitam depan warung kelontong"
                className="w-full h-11 px-3 bg-surface border border-line rounded-lg text-body text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              />
            </div>

            <div className="flex items-center gap-2 pt-1">
              <input
                type="checkbox"
                id="isDefault"
                checked={isDefault}
                onChange={(e) => setIsDefault(e.target.checked)}
                className="w-4 h-4 accent-primary rounded"
              />
              <label htmlFor="isDefault" className="text-caption text-fg select-none">
                Jadikan sebagai alamat utama
              </label>
            </div>
          </div>

          {/* Tombol Aksi */}
          <div className="pt-3 border-t border-line flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-11 px-4 rounded-lg border border-line hover:bg-surface-2 text-caption font-semibold text-fg"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSubmitting || Boolean(ongkirInfo && !ongkirInfo.dalamJangkauan)}
              className="h-11 px-5 rounded-lg bg-primary text-primary-fg hover:opacity-90 disabled:opacity-50 text-caption font-semibold"
            >
              {isSubmitting ? "Menyimpan..." : "Simpan Alamat"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
