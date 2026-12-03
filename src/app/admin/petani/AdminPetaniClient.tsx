"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { AdminTable } from "@/components/admin/AdminTable";
import { AdminCard, AdminEmpty } from "@/components/admin/AdminCard";
import { notify } from "@/lib/notify";
import { simpanPetani, setAktifPetani } from "@/app/actions/admin-petani";
import { Plus, Edit2, UserCheck, UserX, X } from "lucide-react";

interface SellerItem {
  id: string;
  farmName: string;
  location: string;
  bio: string | null;
  active: boolean;
  user: { name: string | null; email: string };
  _count: { products: number };
}

interface UserSeller {
  id: string;
  name: string | null;
  email: string;
  sellerProfile: { id: string } | null;
}

interface AdminPetaniClientProps {
  petaniList: SellerItem[];
  userSellerList: UserSeller[];
}

export function AdminPetaniClient({ petaniList, userSellerList }: AdminPetaniClientProps) {
  const router = useRouter();

  const [modalOpen, setModalOpen] = React.useState(false);
  const [editId, setEditId] = React.useState<string | null>(null);
  const [userId, setUserId] = React.useState("");
  const [farmName, setFarmName] = React.useState("");
  const [location, setLocation] = React.useState("");
  const [bio, setBio] = React.useState("");
  const [loading, setLoading] = React.useState(false);

  // Filter user yang belum punya profil untuk mode Tambah
  const availableUsers = userSellerList.filter((u) => !u.sellerProfile);

  function openTambah() {
    setEditId(null);
    setUserId(availableUsers[0]?.id || "");
    setFarmName("");
    setLocation("");
    setBio("");
    setModalOpen(true);
  }

  function openEdit(p: SellerItem) {
    setEditId(p.id);
    setUserId("");
    setFarmName(p.farmName);
    setLocation(p.location);
    setBio(p.bio || "");
    setModalOpen(true);
  }

  async function handleToggleAktif(p: SellerItem) {
    setLoading(true);
    const res = await setAktifPetani(p.id, !p.active);
    setLoading(false);
    if (res.success) {
      notify.sukses(p.active ? "Petani dinonaktifkan." : "Petani diaktifkan.");
      router.refresh();
    } else {
      notify.galat(res.message);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!editId && !userId) {
      notify.galat("Pilih akun user SELLER terlebih dahulu.");
      return;
    }
    if (!farmName.trim() || farmName.length < 2) {
      notify.galat("Nama kebun minimal 2 karakter.");
      return;
    }
    if (!location.trim() || location.length < 2) {
      notify.galat("Daerah / lokasi asal minimal 2 karakter.");
      return;
    }

    setLoading(true);
    const payload = editId
      ? { userId: "dummy", farmName: farmName.trim(), location: location.trim(), bio: bio.trim() || null }
      : { userId, farmName: farmName.trim(), location: location.trim(), bio: bio.trim() || null };

    const res = await simpanPetani(payload, editId ?? undefined);
    setLoading(false);

    if (res.success) {
      notify.sukses(editId ? "Profil petani diperbarui." : "Petani baru ditambahkan.");
      setModalOpen(false);
      router.refresh();
    } else {
      notify.galat(res.message);
    }
  }

  const tableHeaders = ["Petani / Kebun", "Akun User", "Lokasi", "Produk", "Status", "Aksi"];

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <button
          type="button"
          onClick={openTambah}
          className="btn-interaktif inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-caption font-semibold text-primary-fg hover:opacity-95"
        >
          <Plus className="h-4 w-4" /> Tambah Petani
        </button>
      </div>

      {petaniList.length === 0 ? (
        <AdminEmpty pesan="Belum ada data petani terdaftar." />
      ) : (
        <AdminTable
          headers={tableHeaders}
          kartuMobile={
            <div className="space-y-3">
              {petaniList.map((p) => (
                <AdminCard key={p.id} className="space-y-3 p-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-body font-semibold text-fg">{p.farmName}</p>
                      <p className="text-caption text-muted">{p.location}</p>
                    </div>
                    <span
                      className={
                        "rounded-full px-2 py-0.5 text-[10px] font-semibold " +
                        (p.active ? "bg-primary-soft text-primary" : "bg-muted-soft text-muted")
                      }
                    >
                      {p.active ? "Aktif" : "Nonaktif"}
                    </span>
                  </div>

                  <div className="rounded-lg bg-surface-2 p-2.5 text-caption">
                    <p className="text-muted">
                      Akun: <span className="font-medium text-fg">{p.user.name || p.user.email}</span>
                    </p>
                    <p className="text-muted">
                      Total Produk: <span className="font-semibold text-fg">{p._count.products}</span>
                    </p>
                    {p.bio && <p className="mt-1 text-[11px] text-muted italic">&quot;{p.bio}&quot;</p>}
                  </div>

                  <div className="flex items-center justify-end gap-2 border-t border-line pt-2">
                    <button
                      type="button"
                      onClick={() => openEdit(p)}
                      className="btn-interaktif inline-flex items-center gap-1 rounded-lg border border-line px-2.5 py-1 text-caption font-semibold text-fg hover:bg-surface-2"
                    >
                      <Edit2 className="h-3.5 w-3.5" /> Ubah
                    </button>
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => handleToggleAktif(p)}
                      className="btn-interaktif inline-flex items-center gap-1 rounded-lg border border-line px-2.5 py-1 text-caption font-semibold text-fg hover:bg-surface-2 disabled:opacity-50"
                    >
                      {p.active ? <UserX className="h-3.5 w-3.5" /> : <UserCheck className="h-3.5 w-3.5" />}
                      {p.active ? "Nonaktifkan" : "Aktifkan"}
                    </button>
                  </div>
                </AdminCard>
              ))}
            </div>
          }
        >
          {petaniList.map((p) => (
            <tr key={p.id} className="hover:bg-surface-2">
              <td className="p-3.5">
                <p className="font-semibold text-fg">{p.farmName}</p>
                {p.bio && <p className="line-clamp-1 text-[11px] text-muted">{p.bio}</p>}
              </td>
              <td className="p-3.5 whitespace-nowrap text-fg">
                <p>{p.user.name || "-"}</p>
                <p className="text-[11px] text-muted">{p.user.email}</p>
              </td>
              <td className="p-3.5 whitespace-nowrap text-fg">{p.location}</td>
              <td className="p-3.5 whitespace-nowrap font-semibold text-fg">{p._count.products}</td>
              <td className="p-3.5 whitespace-nowrap">
                <span
                  className={
                    "inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold " +
                    (p.active ? "bg-primary-soft text-primary" : "bg-muted-soft text-muted")
                  }
                >
                  {p.active ? "Aktif" : "Nonaktif"}
                </span>
              </td>
              <td className="p-3.5 whitespace-nowrap">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openEdit(p)}
                    className="btn-interaktif inline-flex items-center gap-1 rounded-lg border border-line px-2.5 py-1 text-caption font-semibold text-fg hover:bg-surface-2"
                  >
                    <Edit2 className="h-3.5 w-3.5" /> Ubah
                  </button>
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => handleToggleAktif(p)}
                    className="btn-interaktif inline-flex items-center gap-1 rounded-lg border border-line px-2.5 py-1 text-caption font-semibold text-fg hover:bg-surface-2 disabled:opacity-50"
                  >
                    {p.active ? "Nonaktifkan" : "Aktifkan"}
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </AdminTable>
      )}

      {/* Modal Tambah / Edit Petani */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-scrim/60 p-4">
          <div className="w-full max-w-md rounded-2xl border border-line bg-surface p-5 shadow-xl">
            <div className="flex items-center justify-between border-b border-line pb-3">
              <h3 className="text-body font-semibold text-fg">
                {editId ? "Ubah Profil Petani" : "Tambah Petani Baru"}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="btn-interaktif rounded-lg p-1 text-muted hover:bg-surface-2"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              {!editId && (
                <div>
                  <label className="text-caption font-medium text-fg">Akun User (Role SELLER)</label>
                  {availableUsers.length === 0 ? (
                    <p className="mt-1 text-caption text-warning">
                      Semua user role SELLER sudah memiliki profil petani. Daftarkan akun baru dengan role SELLER terlebih dahulu.
                    </p>
                  ) : (
                    <select
                      value={userId}
                      onChange={(e) => setUserId(e.target.value)}
                      className="mt-1 w-full rounded-lg border border-line bg-surface px-3 py-2 text-caption text-fg focus:border-primary focus:outline-none"
                    >
                      {availableUsers.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.name ? (u.name + " (" + u.email + ")") : u.email}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
              )}

              <div>
                <label className="text-caption font-medium text-fg">Nama Kebun / Petani</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Kebun Sayur Lembang Asri"
                  value={farmName}
                  onChange={(e) => setFarmName(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-line bg-surface px-3 py-2 text-caption text-fg focus:border-primary focus:outline-none"
                />
              </div>

              <div>
                <label className="text-caption font-medium text-fg">Daerah / Lokasi Asal</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Lembang, Bandung Barat"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-line bg-surface px-3 py-2 text-caption text-fg focus:border-primary focus:outline-none"
                />
              </div>

              <div>
                <label className="text-caption font-medium text-fg">Bio / Deskripsi Kebun (Opsional)</label>
                <textarea
                  rows={3}
                  maxLength={1000}
                  placeholder="Ceritakan metode pertanian ramah lingkungan, sertifikasi, dll..."
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-line bg-surface px-3 py-2 text-caption text-fg focus:border-primary focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 border-t border-line pt-3">
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => setModalOpen(false)}
                  className="btn-interaktif rounded-lg border border-line px-3 py-1.5 text-caption font-semibold text-fg hover:bg-surface-2"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={loading || (!editId && availableUsers.length === 0)}
                  className="btn-interaktif rounded-lg bg-primary px-4 py-1.5 text-caption font-semibold text-primary-fg hover:opacity-90 disabled:opacity-50"
                >
                  {loading ? "Menyimpan..." : "Simpan"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}