"use client";

import * as React from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { AdminCard } from "@/components/admin/AdminCard";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { notify } from "@/lib/notify";
import { simpanProduk, hapusFotoAction } from "@/app/actions/admin-produk";
import { Plus, Trash2, Upload, Calendar, ArrowLeft, Search, Sparkles, X, Check } from "lucide-react";
import Link from "next/link";

interface VariantForm {
  id?: string;
  unit: string;
  unitWeight: number;
  price: number;
  stock: number;
  pernahDipesan?: boolean;
}

interface PhotoItem {
  id: string;
  url: string;
  urutan: number;
  sumber?: string;
  kreditNama?: string | null;
  kreditUrl?: string | null;
  perluDicek?: boolean;
}

interface FormProdukProps {
  initialData?: {
    id: string;
    name: string;
    slug: string;
    categoryId: string;
    sellerId: string;
    description: string;
    storageInfo: string;
    kataKunciFoto?: string;
    harvestedAt: string;
    isPromo: boolean;
    promoPercent: number;
    photos: PhotoItem[];
    variants: VariantForm[];
  };
  categories: { id: string; name: string }[];
  sellers: { id: string; farmName: string }[];
}

export function FormProduk({ initialData, categories, sellers }: FormProdukProps) {
  const router = useRouter();
  const isEdit = Boolean(initialData?.id);

  const [name, setName] = React.useState(initialData?.name || "");
  const [slug, setSlug] = React.useState(initialData?.slug || "");
  const [slugManual, setSlugManual] = React.useState(Boolean(initialData?.slug));
  const [categoryId, setCategoryId] = React.useState(initialData?.categoryId || categories[0]?.id || "");
  const [sellerId, setSellerId] = React.useState(initialData?.sellerId || sellers[0]?.id || "");
  const [description, setDescription] = React.useState(initialData?.description || "");
  const [storageInfo, setStorageInfo] = React.useState(initialData?.storageInfo || "");
  const [kataKunciFoto, setKataKunciFoto] = React.useState(initialData?.kataKunciFoto || "");
  const [harvestedAt, setHarvestedAt] = React.useState(
    initialData?.harvestedAt ? initialData.harvestedAt.slice(0, 10) : new Date().toISOString().slice(0, 10)
  );
  const [isPromo, setIsPromo] = React.useState(initialData?.isPromo || false);
  const [promoPercent, setPromoPercent] = React.useState(initialData?.promoPercent || 0);

  const [variants, setVariants] = React.useState<VariantForm[]>(
    initialData?.variants && initialData.variants.length > 0
      ? initialData.variants
      : [{ unit: "ikat", unitWeight: 250, price: 10000, stock: 10 }]
  );

  const [photos, setPhotos] = React.useState<PhotoItem[]>(initialData?.photos || []);
  const [uploading, setUploading] = React.useState(false);
  const [saving, setSaving] = React.useState(false);

  // State untuk Tab Foto (Unggah Sendiri vs Cari Otomatis Pexels)
  const [tabFoto, setTabFoto] = React.useState<"unggah" | "otomatis">("unggah");
  const [pexelsKueri, setPexelsKueri] = React.useState(initialData?.kataKunciFoto || initialData?.name || "");
  const [pexelsLoading, setPexelsLoading] = React.useState(false);
  const [pexelsPesan, setPexelsPesan] = React.useState<string | null>(null);
  const [pexelsHasil, setPexelsHasil] = React.useState<{
    id: number;
    photographer: string;
    photographerUrl: string;
    url: string;
    previewUrl: string;
  }[]>([]);
  const [pexelsDipilih, setPexelsDipilih] = React.useState<number[]>([]);
  const [applyingPexels, setApplyingPexels] = React.useState(false);
  const [deletingPhotoId, setDeletingPhotoId] = React.useState<string | null>(null);

  // Otomatis bikin slug jika belum diedit manual
  function handleNameChange(val: string) {
    setName(val);
    if (!slugManual && !isEdit) {
      const generated = val
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)+/g, "");
      setSlug(generated);
    }
  }

  function handlePanenHariIni() {
    const today = new Date().toISOString().slice(0, 10);
    setHarvestedAt(today);
  }

  function addVariant() {
    if (variants.length >= 6) {
      notify.peringatan("Maksimal 6 varian per produk.");
      return;
    }
    setVariants([...variants, { unit: "kg", unitWeight: 1000, price: 15000, stock: 0 }]);
  }

  function removeVariant(index: number) {
    if (variants.length <= 1) {
      notify.peringatan("Minimal harus ada 1 varian.");
      return;
    }
    const target = variants[index];
    if (target.pernahDipesan) {
      notify.peringatan("Varian ini pernah dipesan, tidak dapat dihapus.");
      return;
    }
    setVariants(variants.filter((_, i) => i !== index));
  }

  async function handleUploadFoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!initialData?.id) {
      notify.peringatan("Simpan data produk terlebih dahulu sebelum mengunggah foto.");
      return;
    }

    if (photos.length >= 5) {
      notify.peringatan("Maksimal 5 foto per produk.");
      return;
    }

    setUploading(true);
    try {
      const arrayBuffer = await file.arrayBuffer();
      const res = await fetch("/api/admin/foto", {
        method: "POST",
        headers: {
          "x-produk-id": initialData.id,
        },
        body: arrayBuffer,
      });

      const json = await res.json();
      if (!res.ok) {
        notify.galat(json.error || "Gagal mengunggah foto.");
      } else {
        notify.sukses("Foto berhasil diunggah.");
        setPhotos([...photos, { id: json.id, url: json.url, urutan: json.urutan }]);
        router.refresh();
      }
    } catch {
      notify.galat("Terjadi kesalahan jaringan saat upload.");
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  }

  async function handleCariPexels() {
    const kueri = pexelsKueri.trim() || kataKunciFoto.trim() || name.trim();
    if (!kueri) {
      notify.peringatan("Ketik kata kunci foto terlebih dahulu.");
      return;
    }
    setPexelsLoading(true);
    setPexelsPesan(null);
    setPexelsDipilih([]);
    try {
      const res = await fetch("/api/admin/foto/cari", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kueri }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPexelsPesan(data.error || "Gagal mencari foto.");
      } else if (data.message) {
        setPexelsPesan(data.message);
        setPexelsHasil([]);
      } else {
        setPexelsHasil(data.hasil || []);
        if ((data.hasil || []).length === 0) {
          setPexelsPesan(`Tidak ada foto ditemukan untuk '${kueri}'.`);
        }
      }
    } catch {
      setPexelsPesan("Gagal menghubungi server pencarian foto.");
    } finally {
      setPexelsLoading(false);
    }
  }

  function togglePilihPexels(id: number) {
    const sisaSlot = 5 - photos.length;
    if (pexelsDipilih.includes(id)) {
      setPexelsDipilih(pexelsDipilih.filter((x) => x !== id));
    } else {
      if (pexelsDipilih.length >= sisaSlot) {
        notify.peringatan(`Hanya dapat memilih maksimal ${sisaSlot} foto (sisa slot).`);
        return;
      }
      setPexelsDipilih([...pexelsDipilih, id]);
    }
  }

  async function handleTerapkanPexels() {
    if (!initialData?.id) return;
    if (pexelsDipilih.length === 0) {
      notify.peringatan("Pilih minimal satu foto terlebih dahulu.");
      return;
    }
    const sisaSlot = 5 - photos.length;
    if (sisaSlot <= 0) {
      notify.peringatan("Slot foto produk sudah penuh (maksimal 5 foto).");
      return;
    }
    setApplyingPexels(true);
    try {
      const res = await fetch("/api/admin/foto/pilih", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          produkId: initialData.id,
          pexelsIds: pexelsDipilih.slice(0, sisaSlot),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        notify.galat(data.error || "Gagal menyimpan foto dari Pexels.");
      } else {
        notify.sukses(`Berhasil menambahkan ${data.terpilih || data.foto?.length || 0} foto dari Pexels.`);
        if (data.foto) {
          setPhotos((prev) => [...prev, ...data.foto]);
        }
        setPexelsDipilih([]);
        router.refresh();
      }
    } catch {
      notify.galat("Gagal memproses penyimpanan foto.");
    } finally {
      setApplyingPexels(false);
    }
  }

  async function handleHapusFoto(fotoId: string) {
    setDeletingPhotoId(fotoId);
    try {
      const res = await hapusFotoAction(fotoId);
      if (res.success) {
        notify.sukses("Foto berhasil dihapus.");
        setPhotos((prev) => prev.filter((p) => p.id !== fotoId));
        router.refresh();
      } else {
        notify.galat(res.message);
      }
    } catch {
      notify.galat("Gagal menghapus foto.");
    } finally {
      setDeletingPhotoId(null);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return notify.galat("Nama produk wajib diisi.");
    if (!slug.trim()) return notify.galat("Slug produk wajib diisi.");
    if (!categoryId) return notify.galat("Kategori wajib dipilih.");
    if (!sellerId) return notify.galat("Petani wajib dipilih.");
    if (description.length < 10) return notify.galat("Deskripsi minimal 10 karakter.");
    if (variants.length === 0) return notify.galat("Minimal 1 varian.");

    // Simpan tanggal panen awal hari WIB dalam UTC
    const dateUtc = new Date(harvestedAt + "T00:00:00.000+07:00").toISOString();

    setSaving(true);
    const payload = {
      name: name.trim(),
      slug: slug.trim(),
      categoryId,
      sellerId,
      description: description.trim(),
      storageInfo: storageInfo.trim(),
      kataKunciFoto: kataKunciFoto.trim().slice(0, 60),
      harvestedAt: dateUtc,
      isPromo,
      promoPercent: isPromo ? promoPercent : 0,
      variants: variants.map((v) => ({
        id: v.id,
        unit: v.unit.trim(),
        unitWeight: Number(v.unitWeight),
        price: Number(v.price),
        stock: Number(v.stock),
      })),
    };

    const res = await simpanProduk(payload, initialData?.id);
    setSaving(false);

    if (res.success) {
      notify.sukses("Produk berhasil disimpan.");
      if (!isEdit && res.id) {
        router.push("/admin/produk/" + res.id);
      } else {
        router.push("/admin/produk");
        router.refresh();
      }
    } else {
      notify.galat(res.message);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <AdminPageHeader
        judul={isEdit ? ("Ubah Produk: " + (initialData?.name || "")) : "Tambah Produk Baru"}
        deskripsi="Lengkapi informasi katalog pangan lokal, foto, dan varian."
        aksi={
          <Link
            href="/admin/produk"
            className="btn-interaktif inline-flex items-center gap-1.5 rounded-xl border border-line px-3 py-2 text-caption font-semibold text-fg hover:bg-surface-2"
          >
            <ArrowLeft className="h-4 w-4" /> Kembali
          </Link>
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Kolom Kiri: Info Utama & Varian (2 span) */}
        <div className="space-y-6 lg:col-span-2">
          <AdminCard className="space-y-4">
            <h2 className="text-body font-semibold text-fg">Informasi Produk</h2>

            <div>
              <label className="text-caption font-medium text-fg">Nama Produk</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => handleNameChange(e.target.value)}
                placeholder="Contoh: Kangkung Hidroponik Segar"
                className="mt-1 w-full rounded-lg border border-line bg-surface px-3 py-2 text-caption text-fg focus:border-primary focus:outline-none"
              />
            </div>

            <div>
              <label className="text-caption font-medium text-fg">Slug URL</label>
              <input
                type="text"
                required
                value={slug}
                onChange={(e) => {
                  setSlug(e.target.value);
                  setSlugManual(true);
                }}
                placeholder="kangkung-hidroponik-segar"
                className="mt-1 w-full rounded-lg border border-line bg-surface px-3 py-2 text-caption text-fg focus:border-primary focus:outline-none font-mono"
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="text-caption font-medium text-fg">Kategori</label>
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-line bg-surface px-3 py-2 text-caption text-fg focus:border-primary focus:outline-none"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-caption font-medium text-fg">Petani / Kebun (Aktif)</label>
                <select
                  value={sellerId}
                  onChange={(e) => setSellerId(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-line bg-surface px-3 py-2 text-caption text-fg focus:border-primary focus:outline-none"
                >
                  {sellers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.farmName}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="text-caption font-medium text-fg">
                Deskripsi Produk (maks 1000 karakter, min 10)
              </label>
              <textarea
                rows={4}
                maxLength={1000}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Jelaskan karakteristik, kesegaran, dan keunggulan panen lokal..."
                className="mt-1 w-full rounded-lg border border-line bg-surface px-3 py-2 text-caption text-fg focus:border-primary focus:outline-none"
              />
              <p className="mt-1 text-right text-[11px] text-muted">{description.length}/1000</p>
            </div>

            <div>
              <label className="text-caption font-medium text-fg">Petunjuk Penyimpanan</label>
              <input
                type="text"
                maxLength={200}
                value={storageInfo}
                onChange={(e) => setStorageInfo(e.target.value)}
                placeholder="Contoh: Simpan di tempat sejuk atau kulkas suhu 4-8°C"
                className="mt-1 w-full rounded-lg border border-line bg-surface px-3 py-2 text-caption text-fg focus:border-primary focus:outline-none"
              />
            </div>

            <div>
              <label className="text-caption font-medium text-fg">
                Kata Kunci Foto Pexels (opsional, maks 60 karakter)
              </label>
              <input
                type="text"
                maxLength={60}
                value={kataKunciFoto}
                onChange={(e) => {
                  setKataKunciFoto(e.target.value);
                  if (!pexelsKueri || pexelsKueri === kataKunciFoto) {
                    setPexelsKueri(e.target.value);
                  }
                }}
                placeholder="Contoh: bayam hijau, spinach, water spinach (otomatis dari nama jika kosong)"
                className="mt-1 w-full rounded-lg border border-line bg-surface px-3 py-2 text-caption text-fg focus:border-primary focus:outline-none"
              />
              <p className="mt-1 text-[11px] text-muted">
                Kueri khusus saat mencari foto otomatis dari Pexels (maks 60 karakter).
              </p>
            </div>

            <div>
              <label className="text-caption font-medium text-fg">Tanggal Panen</label>
              <div className="mt-1 flex items-center gap-2">
                <input
                  type="date"
                  required
                  value={harvestedAt}
                  onChange={(e) => setHarvestedAt(e.target.value)}
                  className="rounded-lg border border-line bg-surface px-3 py-2 text-caption text-fg focus:border-primary focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handlePanenHariIni}
                  className="btn-interaktif inline-flex items-center gap-1 rounded-lg border border-line bg-surface-2 px-3 py-2 text-caption font-medium text-fg hover:bg-line"
                >
                  <Calendar className="h-3.5 w-3.5" /> Panen Hari Ini
                </button>
              </div>
            </div>
          </AdminCard>

          {/* Varian Produk */}
          <AdminCard className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-body font-semibold text-fg">Varian Satuan & Harga</h2>
                <p className="text-caption text-muted">Minimal 1 varian, maksimal 6 varian.</p>
              </div>
              <button
                type="button"
                onClick={addVariant}
                disabled={variants.length >= 6}
                className="btn-interaktif inline-flex items-center gap-1 rounded-lg border border-line bg-surface-2 px-2.5 py-1.5 text-caption font-semibold text-fg hover:bg-line disabled:opacity-50"
              >
                <Plus className="h-3.5 w-3.5" /> Tambah Varian
              </button>
            </div>

            <div className="space-y-3">
              {variants.map((v, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-1 gap-2 rounded-xl border border-line bg-surface-2 p-3 sm:grid-cols-5 sm:items-center"
                >
                  <div>
                    <label className="text-[11px] font-medium text-muted">Satuan</label>
                    <input
                      type="text"
                      required
                      value={v.unit}
                      onChange={(e) => {
                        const next = [...variants];
                        next[idx].unit = e.target.value;
                        setVariants(next);
                      }}
                      placeholder="ikat, kg, 500gr"
                      className="mt-0.5 w-full rounded border border-line bg-surface px-2 py-1 text-caption text-fg focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-medium text-muted">Bobot (Gram)</label>
                    <input
                      type="number"
                      required
                      min="1"
                      value={v.unitWeight}
                      onChange={(e) => {
                        const next = [...variants];
                        next[idx].unitWeight = parseInt(e.target.value, 10) || 0;
                        setVariants(next);
                      }}
                      className="mt-0.5 w-full rounded border border-line bg-surface px-2 py-1 text-caption text-fg focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-medium text-muted">Harga (Rp)</label>
                    <input
                      type="number"
                      required
                      min="1"
                      value={v.price}
                      onChange={(e) => {
                        const next = [...variants];
                        next[idx].price = parseInt(e.target.value, 10) || 0;
                        setVariants(next);
                      }}
                      className="mt-0.5 w-full rounded border border-line bg-surface px-2 py-1 text-caption text-fg focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-medium text-muted">Stok</label>
                    {isEdit ? (
                      <p className="mt-1 text-caption font-semibold text-fg">
                        {v.stock} <span className="text-[10px] text-muted">(ubah via panel)</span>
                      </p>
                    ) : (
                      <input
                        type="number"
                        required
                        min="0"
                        value={v.stock}
                        onChange={(e) => {
                          const next = [...variants];
                          next[idx].stock = parseInt(e.target.value, 10) || 0;
                          setVariants(next);
                        }}
                        className="mt-0.5 w-full rounded border border-line bg-surface px-2 py-1 text-caption text-fg focus:outline-none"
                      />
                    )}
                  </div>
                  <div className="flex items-center justify-end sm:pt-4">
                    <button
                      type="button"
                      disabled={variants.length <= 1 || v.pernahDipesan}
                      onClick={() => removeVariant(idx)}
                      title={v.pernahDipesan ? "Varian pernah dipesan, tidak dapat dihapus" : "Hapus varian"}
                      className="btn-interaktif inline-flex h-8 w-8 items-center justify-center rounded-lg text-danger hover:bg-danger-soft disabled:opacity-40"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </AdminCard>
        </div>

        {/* Kolom Kanan: Foto & Pengaturan Promo */}
        <div className="space-y-6">
          {/* Foto Produk */}
          <AdminCard className="space-y-4">
            <div>
              <h2 className="text-body font-semibold text-fg">Foto Produk</h2>
              <p className="text-caption text-muted">Maksimal 5 foto. Foto pertama menjadi foto utama.</p>
            </div>

            {/* Galeri Foto yang Ada */}
            {photos.length > 0 && (
              <div className="grid grid-cols-2 gap-2">
                {photos.map((f, i) => (
                  <div
                    key={f.id}
                    className="group relative aspect-square overflow-hidden rounded-xl border border-line bg-surface-2"
                  >
                    <Image src={f.url} alt={"Foto " + (i + 1)} fill className="object-cover" />
                    <span className="absolute bottom-1 left-1 rounded bg-scrim/80 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                      {i === 0 ? "Utama" : ("#" + (i + 1))}
                    </span>
                    {f.sumber === "pexels" && (
                      <span className="absolute top-1 left-1 max-w-[85%] truncate rounded bg-primary/90 px-1.5 py-0.5 text-[9px] font-semibold text-primary-fg">
                        Pexels: {f.kreditNama || "Pexels"}
                      </span>
                    )}
                    {f.perluDicek && (
                      <span className="absolute top-6 left-1 rounded bg-warning px-1.5 py-0.5 text-[9px] font-bold text-white">
                        Perlu Dicek
                      </span>
                    )}
                    <button
                      type="button"
                      disabled={deletingPhotoId === f.id}
                      onClick={() => handleHapusFoto(f.id)}
                      title="Hapus foto"
                      className="absolute top-1 right-1 inline-flex h-6 w-6 items-center justify-center rounded-full bg-danger text-white shadow hover:opacity-90 disabled:opacity-40"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {isEdit ? (
              photos.length < 5 ? (
                <div className="space-y-3 pt-2">
                  {/* Dua Tab: Unggah Sendiri vs Cari Otomatis */}
                  <div className="flex rounded-lg border border-line p-1 bg-surface-2">
                    <button
                      type="button"
                      onClick={() => setTabFoto("unggah")}
                      className={`btn-interaktif flex-1 py-1.5 rounded-md text-caption font-semibold transition-colors ${
                        tabFoto === "unggah"
                          ? "bg-surface text-fg shadow-sm"
                          : "text-muted hover:text-fg"
                      }`}
                    >
                      Unggah sendiri
                    </button>
                    <button
                      type="button"
                      onClick={() => setTabFoto("otomatis")}
                      className={`btn-interaktif flex-1 py-1.5 rounded-md text-caption font-semibold transition-colors ${
                        tabFoto === "otomatis"
                          ? "bg-surface text-fg shadow-sm"
                          : "text-muted hover:text-fg"
                      }`}
                    >
                      Cari otomatis
                    </button>
                  </div>

                  {/* Tab 1: Unggah Sendiri */}
                  {tabFoto === "unggah" && (
                    <label className="btn-interaktif flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-line bg-surface p-4 text-caption font-semibold text-fg hover:border-primary">
                      <Upload className="h-4 w-4 text-muted" />
                      <span>{uploading ? "Mengunggah..." : "Unggah Foto (Maks 2MB)"}</span>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        disabled={uploading}
                        onChange={handleUploadFoto}
                        className="hidden"
                      />
                    </label>
                  )}

                  {/* Tab 2: Cari Otomatis Pexels */}
                  {tabFoto === "otomatis" && (
                    <div className="space-y-3 rounded-xl border border-line bg-surface p-3">
                      <div className="flex gap-2">
                        <input
                          type="text"
                          value={pexelsKueri}
                          onChange={(e) => setPexelsKueri(e.target.value)}
                          placeholder="Kata kunci pencarian foto..."
                          className="flex-1 rounded-lg border border-line bg-surface-2 px-3 py-1.5 text-caption text-fg focus:border-primary focus:outline-none"
                        />
                        <button
                          type="button"
                          disabled={pexelsLoading}
                          onClick={handleCariPexels}
                          className="btn-interaktif inline-flex items-center gap-1 rounded-lg bg-primary px-3 py-1.5 text-caption font-semibold text-primary-fg hover:opacity-95 disabled:opacity-50"
                        >
                          <Search className="h-3.5 w-3.5" />
                          <span>{pexelsLoading ? "Mencari..." : "Cari"}</span>
                        </button>
                      </div>

                      {/* Notifikasi / Pesan Status */}
                      {pexelsPesan && (
                        <div className="rounded-lg bg-surface-2 p-2.5 text-caption text-muted">
                          {pexelsPesan}
                        </div>
                      )}

                      {/* Grid 9 Pratinjau Foto */}
                      {pexelsHasil.length > 0 && (
                        <div className="space-y-3">
                          <p className="text-[11px] text-muted">
                            Pilih foto (maks {5 - photos.length} foto):
                          </p>
                          <div className="grid grid-cols-3 gap-2 max-h-72 overflow-y-auto p-1">
                            {pexelsHasil.map((item) => {
                              const isSelected = pexelsDipilih.includes(item.id);
                              return (
                                <button
                                  type="button"
                                  key={item.id}
                                  onClick={() => togglePilihPexels(item.id)}
                                  className={`btn-interaktif group relative flex flex-col overflow-hidden rounded-lg border text-left transition-all ${
                                    isSelected
                                      ? "border-primary ring-2 ring-primary"
                                      : "border-line hover:border-fg/40"
                                  }`}
                                >
                                  <div className="relative aspect-square w-full bg-surface-2">
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img
                                      src={item.previewUrl}
                                      alt={item.photographer}
                                      loading="lazy"
                                      referrerPolicy="no-referrer"
                                      className="h-full w-full object-cover"
                                    />
                                    {isSelected && (
                                      <span className="absolute top-1 right-1 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-primary-fg">
                                        <Check className="h-3 w-3" />
                                      </span>
                                    )}
                                  </div>
                                  <span className="truncate p-1 text-[10px] text-muted group-hover:text-fg">
                                    Foto: {item.photographer}
                                  </span>
                                </button>
                              );
                            })}
                          </div>

                          <button
                            type="button"
                            disabled={applyingPexels || pexelsDipilih.length === 0}
                            onClick={handleTerapkanPexels}
                            className="btn-interaktif w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-primary py-2 text-caption font-semibold text-primary-fg hover:opacity-95 disabled:opacity-50"
                          >
                            <Sparkles className="h-3.5 w-3.5" />
                            <span>
                              {applyingPexels
                                ? "Menyimpan foto..."
                                : `Pakai foto terpilih (${pexelsDipilih.length})`}
                            </span>
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <p className="rounded-lg bg-surface-2 p-2.5 text-center text-caption text-muted">
                  Batas maksimal 5 foto telah tercapai.
                </p>
              )
            ) : (
              <p className="rounded-lg bg-surface-2 p-3 text-center text-caption text-muted">
                Foto dapat diunggah atau dicari setelah produk berhasil disimpan pertama kali.
              </p>
            )}
          </AdminCard>

          {/* Promo */}
          <AdminCard className="space-y-4">
            <h2 className="text-body font-semibold text-fg">Status Promo</h2>
            <label className="flex items-center gap-2 text-caption text-fg">
              <input
                type="checkbox"
                checked={isPromo}
                onChange={(e) => setIsPromo(e.target.checked)}
                className="h-4 w-4 rounded border-line text-primary focus:ring-primary"
              />
              Tandai sebagai Produk Promo
            </label>

            {isPromo && (
              <div>
                <label className="text-caption font-medium text-fg">Persentase Diskon (%)</label>
                <input
                  type="number"
                  min="0"
                  max="90"
                  value={promoPercent}
                  onChange={(e) => setPromoPercent(parseInt(e.target.value, 10) || 0)}
                  className="mt-1 w-full rounded-lg border border-line bg-surface px-3 py-2 text-caption text-fg focus:border-primary focus:outline-none"
                />
              </div>
            )}
          </AdminCard>

          {/* Tombol Simpan */}
          <div className="flex items-center gap-3">
            <button
              type="submit"
              disabled={saving}
              className="btn-interaktif w-full rounded-xl bg-primary py-2.5 text-caption font-semibold text-primary-fg hover:opacity-95 disabled:opacity-50"
            >
              {saving ? "Menyimpan..." : "Simpan Produk"}
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}