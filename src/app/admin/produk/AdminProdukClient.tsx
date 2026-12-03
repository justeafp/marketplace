"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { AdminTable } from "@/components/admin/AdminTable";
import { AdminCard, AdminEmpty } from "@/components/admin/AdminCard";
import { formatRupiah } from "@/lib/format";
import { notify } from "@/lib/notify";
import { setAktifProduk, aturStok, arsipkanBanyakProduk } from "@/app/actions/admin-produk";
import {
  Search,
  Edit2,
  Archive,
  CheckCircle,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
} from "lucide-react";

interface Variant {
  id: string;
  unit: string;
  unitWeight: number;
  price: number;
  stock: number;
}

interface ProductItem {
  id: string;
  name: string;
  slug: string;
  imageUrl: string;
  active: boolean;
  category: { id: string; name: string };
  seller: { id: string; farmName: string };
  variants: Variant[];
}

interface AdminProdukClientProps {
  produkList: ProductItem[];
  kategoriList: { id: string; name: string }[];
  q: string;
  status: string;
  kategori: string;
  currentPage: number;
  totalPages: number;
  total: number;
  produkAktifTanpaFoto?: { id: string; name: string }[];
}

export function AdminProdukClient({
  produkList,
  kategoriList,
  q: initialQ,
  status: initialStatus,
  kategori: initialKategori,
  currentPage,
  totalPages,
  total,
}: AdminProdukClientProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [search, setSearch] = React.useState(initialQ);
  const [selectedIds, setSelectedIds] = React.useState<string[]>([]);
  const [showBulkModal, setShowBulkModal] = React.useState(false);
  const [loadingAction, setLoadingAction] = React.useState(false);

  // State untuk edit stok inline
  const [editingStokId, setEditingStokId] = React.useState<string | null>(null);
  const [stokInput, setStokInput] = React.useState<string>("");
  const [alasanInput, setAlasanInput] = React.useState<string>("");

  function updateFilter(updates: Record<string, string>) {
    const sp = new URLSearchParams(searchParams?.toString() || "");
    Object.entries(updates).forEach(([k, v]) => {
      if (v === "" || v === "semua") {
        sp.delete(k);
      } else {
        sp.set(k, v);
      }
    });
    sp.delete("page");
    router.push(pathname + "?" + sp.toString());
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    updateFilter({ q: search.trim() });
  }

  async function handleToggleAktif(id: string, currentAktif: boolean) {
    setLoadingAction(true);
    const res = await setAktifProduk(id, !currentAktif);
    setLoadingAction(false);
    if (res.success) {
      notify.sukses(currentAktif ? "Produk berhasil diarsipkan." : "Produk berhasil diaktifkan.");
      router.refresh();
    } else {
      notify.galat(res.message);
    }
  }

  async function handleSimpanStok(v: Variant) {
    const val = parseInt(stokInput, 10);
    if (isNaN(val) || val < 0) {
      notify.galat("Stok harus angka valid >= 0.");
      return;
    }
    setLoadingAction(true);
    const res = await aturStok({
      varianId: v.id,
      stokDilihat: v.stock,
      stokBaru: val,
      alasan: alasanInput.trim() || "Penyesuaian stok admin",
    });
    setLoadingAction(false);
    if (res.success) {
      notify.sukses("Stok berhasil diperbarui.");
      setEditingStokId(null);
      setStokInput("");
      setAlasanInput("");
      router.refresh();
    } else {
      notify.peringatan(res.message || "Gagal mengubah stok.");
    }
  }

  async function handleBulkArchive() {
    if (!selectedIds.length) return;
    setLoadingAction(true);
    const res = await arsipkanBanyakProduk(selectedIds);
    setLoadingAction(false);
    setShowBulkModal(false);
    if (res.success) {
      notify.sukses(selectedIds.length + " produk berhasil diarsipkan.");
      setSelectedIds([]);
      router.refresh();
    } else {
      notify.galat(res.message);
    }
  }

  function toggleSelect(id: string) {
    if (selectedIds.includes(id)) {
      setSelectedIds(selectedIds.filter((item) => item !== id));
    } else {
      setSelectedIds([...selectedIds, id]);
    }
  }

  const tableHeaders = [
    "",
    "Produk",
    "Kategori",
    "Petani",
    "Varian & Stok",
    "Status",
    "Aksi",
  ];

  return (
    <div className="space-y-4">
      {/* Filter bar */}
      <AdminCard className="p-3">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <form onSubmit={handleSearchSubmit} className="flex flex-1 items-center gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                type="text"
                placeholder="Cari nama produk..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full rounded-lg border border-line bg-surface py-2 pl-9 pr-3 text-caption text-fg placeholder:text-muted focus:border-primary focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="btn-interaktif rounded-lg bg-surface-2 px-3 py-2 text-caption font-semibold text-fg hover:bg-line"
            >
              Cari
            </button>
          </form>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={initialKategori}
              onChange={(e) => updateFilter({ kategori: e.target.value })}
              className="rounded-lg border border-line bg-surface px-3 py-2 text-caption text-fg focus:border-primary focus:outline-none"
            >
              <option value="semua">Semua Kategori</option>
              {kategoriList.map((k) => (
                <option key={k.id} value={k.id}>
                  {k.name}
                </option>
              ))}
            </select>

            <select
              value={initialStatus}
              onChange={(e) => updateFilter({ status: e.target.value })}
              className="rounded-lg border border-line bg-surface px-3 py-2 text-caption text-fg focus:border-primary focus:outline-none"
            >
              <option value="semua">Semua Status</option>
              <option value="aktif">Aktif</option>
              <option value="arsip">Diarsipkan</option>
              <option value="stok_rendah">Stok Rendah (&le; 5)</option>
              <option value="habis">Stok Habis (0)</option>
            </select>
          </div>
        </div>
      </AdminCard>

      {/* Bulk action bar */}
      {selectedIds.length > 0 && (
        <div className="flex items-center justify-between rounded-xl border border-warning/30 bg-warning-soft px-4 py-2.5 text-caption text-warning">
          <span>{selectedIds.length} produk dipilih</span>
          <button
            type="button"
            onClick={() => setShowBulkModal(true)}
            className="btn-interaktif inline-flex items-center gap-1.5 rounded-lg bg-warning px-3 py-1 font-semibold text-white hover:opacity-90"
          >
            <Archive className="h-3.5 w-3.5" /> Arsipkan yang dipilih
          </button>
        </div>
      )}

      {/* Daftar Produk */}
      {produkList.length === 0 ? (
        <AdminEmpty pesan="Belum ada data produk yang cocok dengan pencarian atau filter." />
      ) : (
        <AdminTable
          headers={tableHeaders}
          kartuMobile={
            <div className="space-y-3">
              {produkList.map((p) => (
                <AdminCard key={p.id} className="space-y-3 p-4">
                  <div className="flex items-start gap-3">
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(p.id)}
                      onChange={() => toggleSelect(p.id)}
                      className="mt-1 h-4 w-4 rounded border-line text-primary focus:ring-primary"
                    />
                    <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-line bg-surface-2">
                      <Image
                        src={p.imageUrl || "/placeholder.png"}
                        alt={p.name}
                        fill
                        className="object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="truncate text-body font-semibold text-fg">{p.name}</p>
                      <p className="text-caption text-muted">{p.category.name} &bull; {p.seller.farmName}</p>
                      <span
                        className={
                          "mt-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold " +
                          (p.active ? "bg-primary-soft text-primary" : "bg-muted-soft text-muted")
                        }
                      >
                        {p.active ? "Aktif" : "Diarsipkan"}
                      </span>
                    </div>
                  </div>

                  <div className="space-y-1.5 rounded-lg bg-surface-2 p-2.5 text-caption">
                    <p className="font-medium text-fg">Varian & Stok:</p>
                    {p.variants.map((v) => (
                      <div key={v.id} className="flex items-center justify-between text-[11px]">
                        <span>
                          {v.unit} ({formatRupiah(v.price)})
                        </span>
                        <div className="flex items-center gap-2">
                          <span className={v.stock <= 5 ? "font-bold text-danger" : "text-fg"}>
                            Stok: {v.stock}
                          </span>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingStokId(v.id);
                              setStokInput(String(v.stock));
                              setAlasanInput("");
                            }}
                            className="text-primary hover:underline"
                          >
                            Ubah
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="flex items-center justify-end gap-2 border-t border-line pt-2">
                    <Link
                      href={"/admin/produk/" + p.id}
                      className="btn-interaktif inline-flex items-center gap-1 rounded-lg border border-line px-2.5 py-1 text-caption font-semibold text-fg hover:bg-surface-2"
                    >
                      <Edit2 className="h-3.5 w-3.5" /> Ubah
                    </Link>
                    <button
                      type="button"
                      disabled={loadingAction}
                      onClick={() => handleToggleAktif(p.id, p.active)}
                      className="btn-interaktif inline-flex items-center gap-1 rounded-lg border border-line px-2.5 py-1 text-caption font-semibold text-fg hover:bg-surface-2 disabled:opacity-50"
                    >
                      {p.active ? <Archive className="h-3.5 w-3.5" /> : <CheckCircle className="h-3.5 w-3.5" />}
                      {p.active ? "Arsipkan" : "Aktifkan"}
                    </button>
                  </div>
                </AdminCard>
              ))}
            </div>
          }
        >
          {produkList.map((p) => (
            <tr key={p.id} className="hover:bg-surface-2">
              <td className="w-10 p-3.5 text-center">
                <input
                  type="checkbox"
                  checked={selectedIds.includes(p.id)}
                  onChange={() => toggleSelect(p.id)}
                  className="h-4 w-4 rounded border-line text-primary focus:ring-primary"
                />
              </td>
              <td className="p-3.5">
                <div className="flex items-center gap-3">
                  <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-line bg-surface-2">
                    <Image
                      src={p.imageUrl || "/placeholder.png"}
                      alt={p.name}
                      fill
                      className="object-cover"
                    />
                  </div>
                  <div>
                    <p className="font-semibold text-fg">{p.name}</p>
                    <p className="text-[11px] text-muted">/{p.slug}</p>
                  </div>
                </div>
              </td>
              <td className="p-3.5 whitespace-nowrap text-fg">{p.category.name}</td>
              <td className="p-3.5 whitespace-nowrap text-fg">{p.seller.farmName}</td>
              <td className="p-3.5">
                <div className="space-y-1">
                  {p.variants.map((v) => (
                    <div key={v.id} className="flex items-center gap-2 text-[11px]">
                      <span className="font-medium text-fg">
                        {v.unit}: {formatRupiah(v.price)}
                      </span>
                      <span
                        className={
                          "rounded px-1.5 py-0.2 text-[10px] font-semibold " +
                          (v.stock === 0
                            ? "bg-danger-soft text-danger"
                            : v.stock <= 5
                              ? "bg-warning-soft text-warning"
                              : "bg-surface-2 text-fg")
                        }
                      >
                        stok {v.stock}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingStokId(v.id);
                          setStokInput(String(v.stock));
                          setAlasanInput("");
                        }}
                        className="text-primary hover:underline text-[10px]"
                      >
                        Ubah stok
                      </button>
                    </div>
                  ))}
                </div>
              </td>
              <td className="p-3.5 whitespace-nowrap">
                <span
                  className={
                    "inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold " +
                    (p.active ? "bg-primary-soft text-primary" : "bg-muted-soft text-muted")
                  }
                >
                  {p.active ? "Aktif" : "Diarsipkan"}
                </span>
              </td>
              <td className="p-3.5 whitespace-nowrap">
                <div className="flex items-center gap-2">
                  <Link
                    href={"/admin/produk/" + p.id}
                    className="btn-interaktif inline-flex items-center gap-1 rounded-lg border border-line px-2.5 py-1 text-caption font-semibold text-fg hover:bg-surface-2"
                  >
                    <Edit2 className="h-3.5 w-3.5" /> Ubah
                  </Link>
                  <button
                    type="button"
                    disabled={loadingAction}
                    onClick={() => handleToggleAktif(p.id, p.active)}
                    className="btn-interaktif inline-flex items-center gap-1 rounded-lg border border-line px-2.5 py-1 text-caption font-semibold text-fg hover:bg-surface-2 disabled:opacity-50"
                  >
                    {p.active ? "Arsipkan" : "Aktifkan"}
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </AdminTable>
      )}

      {/* Paginasi */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between border-t border-line pt-4 text-caption text-muted">
          <p>
            Menampilkan halaman {currentPage} dari {totalPages} ({total} produk)
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={currentPage <= 1}
              onClick={() => updateFilter({ page: String(currentPage - 1) })}
              className="btn-interaktif inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line hover:bg-surface-2 disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              disabled={currentPage >= totalPages}
              onClick={() => updateFilter({ page: String(currentPage + 1) })}
              className="btn-interaktif inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line hover:bg-surface-2 disabled:opacity-40"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Modal Edit Stok Inline */}
      {editingStokId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-scrim/60 p-4">
          <div className="w-full max-w-sm rounded-2xl border border-line bg-surface p-5 shadow-xl">
            <h3 className="text-body font-semibold text-fg">Ubah Stok Varian</h3>
            <p className="mt-1 text-caption text-muted">
              Pembaruan stok menggunakan mekanisme optimistic lock aman terhadap pesanan bersamaan.
            </p>
            <div className="mt-4 space-y-3">
              <div>
                <label className="text-caption font-medium text-fg">Stok Baru</label>
                <input
                  type="number"
                  min="0"
                  value={stokInput}
                  onChange={(e) => setStokInput(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-line bg-surface px-3 py-2 text-body text-fg focus:border-primary focus:outline-none"
                />
              </div>
              <div>
                <label className="text-caption font-medium text-fg">Alasan Perubahan (maks 100 char)</label>
                <input
                  type="text"
                  maxLength={100}
                  placeholder="Contoh: Stok masuk dari panen"
                  value={alasanInput}
                  onChange={(e) => setAlasanInput(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-line bg-surface px-3 py-2 text-caption text-fg focus:border-primary focus:outline-none"
                />
              </div>
            </div>
            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={loadingAction}
                onClick={() => setEditingStokId(null)}
                className="btn-interaktif rounded-lg border border-line px-3 py-1.5 text-caption font-semibold text-fg hover:bg-surface-2"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={loadingAction}
                onClick={() => {
                  for (const prod of produkList) {
                    const foundVar = prod.variants.find((v) => v.id === editingStokId);
                    if (foundVar) {
                      handleSimpanStok(foundVar);
                      break;
                    }
                  }
                }}
                className="btn-interaktif rounded-lg bg-primary px-3 py-1.5 text-caption font-semibold text-primary-fg hover:opacity-90 disabled:opacity-50"
              >
                {loadingAction ? "Menyimpan..." : "Simpan Stok"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Dialog Bulk Archive */}
      {showBulkModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-scrim/60 p-4">
          <div className="w-full max-w-sm rounded-2xl border border-line bg-surface p-5 shadow-xl">
            <div className="flex items-center gap-3 text-warning">
              <AlertTriangle className="h-6 w-6 shrink-0" />
              <h3 className="text-body font-semibold text-fg">Arsipkan Produk Terpilih?</h3>
            </div>
            <p className="mt-2 text-caption text-muted">
              Sebanyak <strong>{selectedIds.length}</strong> produk akan dinonaktifkan dari katalog dan tidak dapat dibeli oleh pelanggan.
            </p>
            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={loadingAction}
                onClick={() => setShowBulkModal(false)}
                className="btn-interaktif rounded-lg border border-line px-3 py-1.5 text-caption font-semibold text-fg hover:bg-surface-2"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={loadingAction}
                onClick={handleBulkArchive}
                className="btn-interaktif rounded-lg bg-danger px-3 py-1.5 text-caption font-semibold text-white hover:opacity-90 disabled:opacity-50"
              >
                {loadingAction ? "Memproses..." : "Ya, Arsipkan"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}