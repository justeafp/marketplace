"use client";

import * as React from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import { AdminTable } from "@/components/admin/AdminTable";
import { AdminCard, AdminEmpty } from "@/components/admin/AdminCard";
import { notify } from "@/lib/notify";
import { simpanUser, hapusUser, ubahRoleUser } from "@/app/actions/admin-users";
import {
  Search,
  Plus,
  Edit2,
  Trash2,
  Shield,
  UserCheck,
  ChevronLeft,
  ChevronRight,
  X,
  AlertTriangle,
} from "lucide-react";

interface UserItem {
  id: string;
  name: string | null;
  email: string;
  role: string;
  createdAt: Date;
  sellerProfile: { farmName: string } | null;
  _count: { orders: number; addresses: number };
}

interface AdminUsersClientProps {
  users: UserItem[];
  q: string;
  role: string;
  currentPage: number;
  totalPages: number;
  total: number;
  currentAdminId: string;
}

export function AdminUsersClient({
  users,
  q: initialQ,
  role: initialRole,
  currentPage,
  totalPages,
  total,
  currentAdminId,
}: AdminUsersClientProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [search, setSearch] = React.useState(initialQ);
  const [modalOpen, setModalOpen] = React.useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = React.useState(false);
  const [targetDelete, setTargetDelete] = React.useState<UserItem | null>(null);

  // Form states
  const [editId, setEditId] = React.useState<string | null>(null);
  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [userRole, setUserRole] = React.useState<"CUSTOMER" | "SELLER" | "ADMIN">("CUSTOMER");
  const [password, setPassword] = React.useState("");
  const [loading, setLoading] = React.useState(false);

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

  function openTambah() {
    setEditId(null);
    setName("");
    setEmail("");
    setUserRole("CUSTOMER");
    setPassword("");
    setModalOpen(true);
  }

  function openEdit(u: UserItem) {
    setEditId(u.id);
    setName(u.name || "");
    setEmail(u.email);
    setUserRole(u.role as "CUSTOMER" | "SELLER" | "ADMIN");
    setPassword("");
    setModalOpen(true);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || name.length < 2) return notify.galat("Nama minimal 2 karakter.");
    if (!email.trim() || !email.includes("@")) return notify.galat("Email valid harus diisi.");
    if (!editId && (!password || password.length < 6)) {
      return notify.galat("Sandi minimal 6 karakter untuk pengguna baru.");
    }

    setLoading(true);
    const res = await simpanUser(
      {
        name: name.trim(),
        email: email.trim(),
        role: userRole,
        password: password || undefined,
      },
      editId ?? undefined
    );
    setLoading(false);

    if (res.success) {
      notify.sukses(editId ? "Data pengguna berhasil diperbarui." : "Pengguna baru berhasil dibuat.");
      setModalOpen(false);
      router.refresh();
    } else {
      notify.galat(res.message);
    }
  }

  async function handleHapus() {
    if (!targetDelete) return;
    setLoading(true);
    const res = await hapusUser(targetDelete.id);
    setLoading(false);
    setDeleteModalOpen(false);

    if (res.success) {
      notify.sukses("Pengguna berhasil dihapus.");
      router.refresh();
    } else {
      notify.galat(res.message);
    }
  }

  async function handleQuickRoleChange(u: UserItem, newRole: "CUSTOMER" | "SELLER" | "ADMIN") {
    if (u.role === newRole) return;
    setLoading(true);
    const res = await ubahRoleUser(u.id, newRole);
    setLoading(false);

    if (res.success) {
      notify.sukses("Role " + u.email + " diubah menjadi " + newRole);
      router.refresh();
    } else {
      notify.galat(res.message);
    }
  }

  const tableHeaders = ["Pengguna", "Peran / Hak Akses", "Aktivitas", "Tanggal Terdaftar", "Aksi"];

  return (
    <div className="space-y-4">
      {/* Bar Pencarian & Filter */}
      <AdminCard className="p-3">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <form onSubmit={handleSearchSubmit} className="flex flex-1 items-center gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                type="text"
                placeholder="Cari nama atau email pengguna..."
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

          <div className="flex items-center gap-2">
            <select
              value={initialRole}
              onChange={(e) => updateFilter({ role: e.target.value })}
              className="rounded-lg border border-line bg-surface px-3 py-2 text-caption text-fg focus:border-primary focus:outline-none"
            >
              <option value="semua">Semua Role</option>
              <option value="CUSTOMER">Customer</option>
              <option value="SELLER">Seller / Petani</option>
              <option value="ADMIN">Admin</option>
            </select>

            <button
              type="button"
              onClick={openTambah}
              className="btn-interaktif inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-caption font-semibold text-primary-fg hover:opacity-95"
            >
              <Plus className="h-4 w-4" /> Tambah User
            </button>
          </div>
        </div>
      </AdminCard>

      {/* Tabel Pengguna */}
      {users.length === 0 ? (
        <AdminEmpty pesan="Belum ada pengguna yang sesuai dengan pencarian atau filter." />
      ) : (
        <AdminTable
          headers={tableHeaders}
          kartuMobile={
            <div className="space-y-3">
              {users.map((u) => (
                <AdminCard key={u.id} className="space-y-3 p-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="font-semibold text-fg">{u.name || "Tanpa Nama"}</p>
                      <p className="text-caption text-muted">{u.email}</p>
                    </div>
                    <span
                      className={
                        "rounded-full px-2.5 py-0.5 text-[11px] font-semibold " +
                        (u.role === "ADMIN"
                          ? "bg-danger-soft text-danger"
                          : u.role === "SELLER"
                            ? "bg-warning-soft text-warning"
                            : "bg-primary-soft text-primary")
                      }
                    >
                      {u.role}
                    </span>
                  </div>

                  <div className="rounded-lg bg-surface-2 p-2.5 text-caption space-y-1">
                    <p className="text-muted">
                      Total Pesanan: <span className="font-semibold text-fg">{u._count.orders}</span>
                    </p>
                    {u.sellerProfile && (
                      <p className="text-muted">
                        Kebun: <span className="font-medium text-fg">{u.sellerProfile.farmName}</span>
                      </p>
                    )}
                  </div>

                  <div className="flex items-center justify-end gap-2 border-t border-line pt-2">
                    <button
                      type="button"
                      onClick={() => openEdit(u)}
                      className="btn-interaktif inline-flex items-center gap-1 rounded-lg border border-line px-2.5 py-1 text-caption font-semibold text-fg hover:bg-surface-2"
                    >
                      <Edit2 className="h-3.5 w-3.5" /> Ubah
                    </button>
                    {u.id !== currentAdminId && (
                      <button
                        type="button"
                        onClick={() => {
                          setTargetDelete(u);
                          setDeleteModalOpen(true);
                        }}
                        className="btn-interaktif inline-flex items-center gap-1 rounded-lg border border-line px-2.5 py-1 text-caption font-semibold text-danger hover:bg-danger-soft"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Hapus
                      </button>
                    )}
                  </div>
                </AdminCard>
              ))}
            </div>
          }
        >
          {users.map((u) => (
            <tr key={u.id} className="hover:bg-surface-2">
              <td className="p-3.5">
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-surface-2 text-caption font-bold text-fg">
                    {(u.name || u.email).slice(0, 1).toUpperCase()}
                  </div>
                  <div>
                    <p className="font-semibold text-fg">{u.name || "Tanpa Nama"}</p>
                    <p className="text-[11px] text-muted">{u.email}</p>
                  </div>
                </div>
              </td>
              <td className="p-3.5 whitespace-nowrap">
                <select
                  disabled={u.id === currentAdminId || loading}
                  value={u.role}
                  onChange={(e) =>
                    handleQuickRoleChange(u, e.target.value as "CUSTOMER" | "SELLER" | "ADMIN")
                  }
                  className={
                    "rounded-full px-2.5 py-1 text-[11px] font-semibold border border-line focus:outline-none " +
                    (u.role === "ADMIN"
                      ? "bg-danger-soft text-danger"
                      : u.role === "SELLER"
                        ? "bg-warning-soft text-warning"
                        : "bg-primary-soft text-primary")
                  }
                >
                  <option value="CUSTOMER">CUSTOMER</option>
                  <option value="SELLER">SELLER</option>
                  <option value="ADMIN">ADMIN</option>
                </select>
              </td>
              <td className="p-3.5 whitespace-nowrap text-caption text-fg">
                <p>{u._count.orders} pesanan</p>
                {u.sellerProfile && (
                  <p className="text-[11px] text-muted">Kebun: {u.sellerProfile.farmName}</p>
                )}
              </td>
              <td className="p-3.5 whitespace-nowrap text-caption text-muted">
                {new Date(u.createdAt).toLocaleDateString("id-ID", {
                  day: "numeric",
                  month: "short",
                  year: "numeric",
                })}
              </td>
              <td className="p-3.5 whitespace-nowrap">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => openEdit(u)}
                    className="btn-interaktif inline-flex items-center gap-1 rounded-lg border border-line px-2.5 py-1 text-caption font-semibold text-fg hover:bg-surface-2"
                  >
                    <Edit2 className="h-3.5 w-3.5" /> Ubah
                  </button>
                  {u.id !== currentAdminId && (
                    <button
                      type="button"
                      onClick={() => {
                        setTargetDelete(u);
                        setDeleteModalOpen(true);
                      }}
                      className="btn-interaktif inline-flex items-center gap-1 rounded-lg border border-line px-2.5 py-1 text-caption font-semibold text-danger hover:bg-danger-soft"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Hapus
                    </button>
                  )}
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
            Menampilkan halaman {currentPage} dari {totalPages} ({total} pengguna)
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

      {/* Modal Tambah / Edit User */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-scrim/60 p-4">
          <div className="w-full max-w-md rounded-2xl border border-line bg-surface p-5 shadow-xl">
            <div className="flex items-center justify-between border-b border-line pb-3">
              <h3 className="text-body font-semibold text-fg">
                {editId ? "Ubah Data Pengguna" : "Tambah Pengguna Baru"}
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
              <div>
                <label className="text-caption font-medium text-fg">Nama Lengkap</label>
                <input
                  type="text"
                  required
                  placeholder="Contoh: Budi Santoso"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-line bg-surface px-3 py-2 text-caption text-fg focus:border-primary focus:outline-none"
                />
              </div>

              <div>
                <label className="text-caption font-medium text-fg">Alamat Email</label>
                <input
                  type="email"
                  required
                  placeholder="budi@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-line bg-surface px-3 py-2 text-caption text-fg focus:border-primary focus:outline-none"
                />
              </div>

              <div>
                <label className="text-caption font-medium text-fg">Peran / Hak Akses (Role)</label>
                <select
                  disabled={editId === currentAdminId}
                  value={userRole}
                  onChange={(e) => setUserRole(e.target.value as "CUSTOMER" | "SELLER" | "ADMIN")}
                  className="mt-1 w-full rounded-lg border border-line bg-surface px-3 py-2 text-caption text-fg focus:border-primary focus:outline-none"
                >
                  <option value="CUSTOMER">CUSTOMER (Pelanggan Pembeli)</option>
                  <option value="SELLER">SELLER (Mitra Petani / Produsen)</option>
                  <option value="ADMIN">ADMIN (Pengelola Sistem)</option>
                </select>
              </div>

              <div>
                <label className="text-caption font-medium text-fg">
                  Kata Sandi {editId ? "(Kosongkan jika tidak ingin mengubah)" : "(Wajib diisi)"}
                </label>
                <input
                  type="password"
                  placeholder={editId ? "••••••••" : "Minimal 6 karakter"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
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
                  disabled={loading}
                  className="btn-interaktif rounded-lg bg-primary px-4 py-1.5 text-caption font-semibold text-primary-fg hover:opacity-90 disabled:opacity-50"
                >
                  {loading ? "Menyimpan..." : "Simpan Pengguna"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Dialog Konfirmasi Hapus */}
      {deleteModalOpen && targetDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-scrim/60 p-4">
          <div className="w-full max-w-sm rounded-2xl border border-line bg-surface p-5 shadow-xl">
            <div className="flex items-center gap-3 text-danger">
              <AlertTriangle className="h-6 w-6 shrink-0" />
              <h3 className="text-body font-semibold text-fg">Hapus Pengguna?</h3>
            </div>
            <p className="mt-2 text-caption text-muted">
              Pengguna <strong>{targetDelete.name || targetDelete.email}</strong> ({targetDelete.email}) akan dihapus secara permanen dari sistem.
            </p>
            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={loading}
                onClick={() => setDeleteModalOpen(false)}
                className="btn-interaktif rounded-lg border border-line px-3 py-1.5 text-caption font-semibold text-fg hover:bg-surface-2"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={handleHapus}
                className="btn-interaktif rounded-lg bg-danger px-3 py-1.5 text-caption font-semibold text-white hover:opacity-90 disabled:opacity-50"
              >
                {loading ? "Menghapus..." : "Ya, Hapus"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}