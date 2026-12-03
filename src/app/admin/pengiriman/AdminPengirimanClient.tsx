"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { formatRupiah } from "@/lib/format";
import { notify } from "@/lib/notify";
import { Card } from "@/components/ui/Card";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { Button } from "@/components/ui/Button";
import {
  simpanPengaturanToko,
  simpanTitikToko,
  tambahTanggalLibur,
  hapusTanggalLibur,
} from "@/app/actions/admin-pengiriman";
import { AlertCircle, Trash2, MapPin } from "lucide-react";
import type { PengaturanTokoData } from "@/lib/pengaturan";

const PetaLokasi = dynamic(() => import("@/components/checkout/PetaLokasi"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-[280px] sm:h-[360px] bg-surface-2 rounded-xl flex items-center justify-center text-caption text-muted animate-pulse">
      Memuat peta...
    </div>
  ),
});

interface AdminPengirimanClientProps {
  settings: PengaturanTokoData;
  liburList: { id: string; date: string; reason: string }[];
  tokoSudahDiatur: boolean;
  tokoAlamatHint: string;
}

export function AdminPengirimanClient({
  settings,
  liburList: initialLibur,
  tokoSudahDiatur,
  tokoAlamatHint,
}: AdminPengirimanClientProps) {
  // Form pengaturan tarif
  const [ratePerKm, setRatePerKm] = React.useState(settings.ratePerKm);
  const [roadFactor, setRoadFactor] = React.useState(settings.roadFactor);
  const [maxDistanceKm, setMaxDistanceKm] = React.useState(settings.maxDistanceKm);
  const [minSpend, setMinSpend] = React.useState(settings.minSpend);
  const [freeShippingMin, setFreeShippingMin] = React.useState(settings.freeShippingMin);
  const [maxDaysAhead, setMaxDaysAhead] = React.useState(settings.maxDaysAhead);
  const [isSaving, setIsSaving] = React.useState(false);

  // Titik toko
  const [tokoLat, setTokoLat] = React.useState<number | null>(settings.tokoLat);
  const [tokoLng, setTokoLng] = React.useState<number | null>(settings.tokoLng);
  const [isSavingTitik, setIsSavingTitik] = React.useState(false);

  // Tanggal libur
  const [liburList, setLiburList] = React.useState(initialLibur);
  const [newLiburDate, setNewLiburDate] = React.useState("");
  const [newLiburReason, setNewLiburReason] = React.useState("");
  const [isAddingLibur, setIsAddingLibur] = React.useState(false);

  const handleSavePengaturan = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const res = await simpanPengaturanToko({
        ratePerKm,
        roadFactor,
        maxDistanceKm,
        minSpend,
        freeShippingMin,
        maxDaysAhead,
      });
      if (res.success) {
        notify.sukses("Pengaturan pengiriman berhasil disimpan.");
      } else {
        notify.galat(res.message || "Gagal menyimpan pengaturan.");
      }
    } catch {
      notify.galat("Terjadi kesalahan saat menyimpan.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveTitik = async () => {
    if (tokoLat === null || tokoLng === null) {
      notify.galat("Geser peta ke titik toko terlebih dahulu.");
      return;
    }
    setIsSavingTitik(true);
    try {
      const res = await simpanTitikToko({ lat: tokoLat, lng: tokoLng });
      if (res.success) {
        notify.sukses("Titik toko berhasil disimpan.");
      } else {
        notify.galat(res.message || "Gagal menyimpan titik toko.");
      }
    } catch {
      notify.galat("Terjadi kesalahan saat menyimpan titik toko.");
    } finally {
      setIsSavingTitik(false);
    }
  };

  const handleAddLibur = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLiburDate || !newLiburReason.trim()) return;
    setIsAddingLibur(true);
    try {
      const res = await tambahTanggalLibur({ date: newLiburDate, reason: newLiburReason.trim() });
      if (res.success) {
        notify.sukses("Tanggal libur ditambahkan.");
        setLiburList((prev) => [
          ...prev,
          { id: Date.now().toString(), date: newLiburDate, reason: newLiburReason.trim() },
        ]);
        setNewLiburDate("");
        setNewLiburReason("");
      } else {
        notify.galat(res.message || "Gagal menambah tanggal libur.");
      }
    } catch {
      notify.galat("Terjadi kesalahan.");
    } finally {
      setIsAddingLibur(false);
    }
  };

  const handleHapusLibur = async (id: string) => {
    try {
      const res = await hapusTanggalLibur(id);
      if (res.success) {
        notify.sukses("Tanggal libur dihapus.");
        setLiburList((prev) => prev.filter((l) => l.id !== id));
      } else {
        notify.galat(res.message || "Gagal menghapus.");
      }
    } catch {
      notify.galat("Terjadi kesalahan.");
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 space-y-8">
      <AdminPageHeader
        judul="Pengaturan Pengiriman"
        deskripsi="Kelola tarif, jangkauan, jadwal, dan titik toko."
      />

      {/* Banner jika titik toko belum diatur */}
      {!tokoSudahDiatur && (
        <div className="p-4 bg-warning-soft border border-warning/20 rounded-xl text-caption text-warning flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>
            <strong>Titik toko belum diatur.</strong> Ongkir tidak dapat dihitung hingga koordinat toko disimpan.
          </span>
        </div>
      )}

      {/* Form Pengaturan Tarif */}
      <Card className="p-5 space-y-5">
        <h2 className="text-h2 text-fg border-b border-line pb-3">Tarif &amp; Jangkauan</h2>
        <form onSubmit={handleSavePengaturan} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="text-caption text-muted block mb-1">Tarif per km (Rp)</label>
              <input
                type="number"
                min={1000}
                max={100000}
                step={500}
                value={ratePerKm}
                onChange={(e) => setRatePerKm(Number(e.target.value))}
                className="w-full h-10 px-3 bg-surface border border-line rounded-lg text-body text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              />
              <span className="text-[11px] text-muted mt-0.5 block">{formatRupiah(ratePerKm)} / km</span>
            </div>
            <div>
              <label className="text-caption text-muted block mb-1">Faktor jalan (1.0 – 2.0)</label>
              <input
                type="number"
                min={1.0}
                max={2.0}
                step={0.05}
                value={roadFactor}
                onChange={(e) => setRoadFactor(Number(e.target.value))}
                className="w-full h-10 px-3 bg-surface border border-line rounded-lg text-body text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              />
              <span className="text-[11px] text-muted mt-0.5 block">Estimasi jarak jalan = garis lurus × {roadFactor}</span>
            </div>
            <div>
              <label className="text-caption text-muted block mb-1">Jangkauan maksimal (km)</label>
              <input
                type="number"
                min={1}
                max={100}
                value={maxDistanceKm}
                onChange={(e) => setMaxDistanceKm(Number(e.target.value))}
                className="w-full h-10 px-3 bg-surface border border-line rounded-lg text-body text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              />
            </div>
            <div>
              <label className="text-caption text-muted block mb-1">Rentang kalender (hari)</label>
              <input
                type="number"
                min={1}
                max={60}
                value={maxDaysAhead}
                onChange={(e) => setMaxDaysAhead(Number(e.target.value))}
                className="w-full h-10 px-3 bg-surface border border-line rounded-lg text-body text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              />
            </div>
            <div>
              <label className="text-caption text-muted block mb-1">Minimal belanja (Rp)</label>
              <input
                type="number"
                min={0}
                step={1000}
                value={minSpend}
                onChange={(e) => setMinSpend(Number(e.target.value))}
                className="w-full h-10 px-3 bg-surface border border-line rounded-lg text-body text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              />
              <span className="text-[11px] text-muted mt-0.5 block">{formatRupiah(minSpend)}</span>
            </div>
            <div>
              <label className="text-caption text-muted block mb-1">Ambang gratis ongkir (Rp)</label>
              <input
                type="number"
                min={0}
                step={1000}
                value={freeShippingMin}
                onChange={(e) => setFreeShippingMin(Number(e.target.value))}
                className="w-full h-10 px-3 bg-surface border border-line rounded-lg text-body text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              />
              <span className="text-[11px] text-muted mt-0.5 block">{formatRupiah(freeShippingMin)}</span>
            </div>
          </div>
          <div className="flex justify-end pt-2">
            <Button type="submit" variant="primary" disabled={isSaving}>
              {isSaving ? "Menyimpan..." : "Simpan Pengaturan"}
            </Button>
          </div>
        </form>
      </Card>

      {/* Titik Toko via Peta */}
      <Card className="p-5 space-y-4">
        <div>
          <h2 className="text-h2 text-fg border-b border-line pb-3">Titik Lokasi Toko</h2>
          <p className="text-caption text-muted mt-2">
            Titik toko hanya terlihat di halaman ini. Koordinat disimpan di database dan tidak dikirim ke pembeli.
          </p>
          {tokoAlamatHint && (
            <p className="text-caption text-primary mt-1">{tokoAlamatHint}</p>
          )}
        </div>
        <PetaLokasi
          initialLat={tokoLat}
          initialLng={tokoLng}
          onKoordinatChange={(lat, lng) => {
            setTokoLat(lat);
            setTokoLng(lng);
          }}
        />
        <div className="flex items-center justify-between pt-2">
          <span className="text-caption text-muted flex items-center gap-1">
            <MapPin className="w-4 h-4" />
            {tokoLat !== null && tokoLng !== null
              ? `Koordinat: ${tokoLat.toFixed(5)}, ${tokoLng.toFixed(5)}`
              : "Belum ada titik tersimpan"}
          </span>
          <Button
            type="button"
            variant="primary"
            onClick={handleSaveTitik}
            disabled={isSavingTitik || tokoLat === null}
          >
            {isSavingTitik ? "Menyimpan..." : "Simpan Titik Toko"}
          </Button>
        </div>
      </Card>

      {/* Tanggal Libur */}
      <Card className="p-5 space-y-4">
        <h2 className="text-h2 text-fg border-b border-line pb-3">Tanggal Libur</h2>
        <form onSubmit={handleAddLibur} className="flex flex-wrap gap-3 items-end">
          <div>
            <label className="text-caption text-muted block mb-1">Tanggal</label>
            <input
              type="date"
              required
              value={newLiburDate}
              onChange={(e) => setNewLiburDate(e.target.value)}
              className="h-10 px-3 bg-surface border border-line rounded-lg text-body text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            />
          </div>
          <div className="flex-1 min-w-[180px]">
            <label className="text-caption text-muted block mb-1">Alasan</label>
            <input
              type="text"
              required
              maxLength={100}
              placeholder="Contoh: Hari Raya Idul Fitri"
              value={newLiburReason}
              onChange={(e) => setNewLiburReason(e.target.value)}
              className="w-full h-10 px-3 bg-surface border border-line rounded-lg text-body text-fg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            />
          </div>
          <Button type="submit" variant="outline" disabled={isAddingLibur}>
            {isAddingLibur ? "Menambah..." : "Tambah Libur"}
          </Button>
        </form>

        {liburList.length === 0 ? (
          <p className="text-caption text-muted">Belum ada tanggal libur terdaftar.</p>
        ) : (
          <div className="divide-y divide-line">
            {liburList.map((l) => (
              <div key={l.id} className="py-2.5 flex items-center justify-between gap-3">
                <div>
                  <span className="font-semibold text-fg text-body">{l.date}</span>
                  <span className="text-caption text-muted ml-2">{l.reason}</span>
                </div>
                <button
                  type="button"
                  onClick={() => handleHapusLibur(l.id)}
                  className="btn-interaktif text-muted hover:text-danger p-1"
                  aria-label="Hapus tanggal libur"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
