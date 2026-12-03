import { notFound } from "next/navigation";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { AdminProdukClient } from "./AdminProdukClient";
import { Plus } from "lucide-react";

export default async function AdminProdukPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; kategori?: string; page?: string }>;
}) {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== "ADMIN") {
    notFound();
  }

  const { q = "", status = "semua", kategori = "semua", page = "1" } = await searchParams;
  const currentPage = Math.max(1, parseInt(page, 10) || 1);
  const pageSize = 20;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const where: any = {};
  if (q.trim()) {
    where.name = { contains: q.trim() };
  }
  if (kategori !== "semua") {
    where.categoryId = kategori;
  }
  if (status === "aktif") {
    where.active = true;
  } else if (status === "arsip") {
    where.active = false;
  } else if (status === "stok_rendah") {
    where.variants = { some: { stock: { lte: 5, gt: 0 } } };
  } else if (status === "habis") {
    where.variants = { every: { stock: 0 } };
  } else if (status === "foto_belum_dicek") {
    where.photos = { some: { perluDicek: true } };
  }

  const [total, produkList, kategoriList, produkAktifTanpaFoto] = await Promise.all([
    prisma.product.count({ where }),
    prisma.product.findMany({
      where,
      skip: (currentPage - 1) * pageSize,
      take: pageSize,
      orderBy: { createdAt: "desc" },
      include: {
        category: true,
        seller: true,
        variants: { orderBy: { isDefault: "desc" } },
        photos: { orderBy: { urutan: "asc" } },
      },
    }),
    prisma.category.findMany({ orderBy: { name: "asc" } }),
    prisma.product.findMany({
      where: { active: true, photos: { none: {} } },
      take: 20,
      select: { id: true, name: true },
    }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6">
      <AdminPageHeader
        judul="Produk Katalog"
        deskripsi="Kelola katalog produk, foto, varian satuan, dan stok."
        aksi={
          <Link
            href="/admin/produk/baru"
            className="btn-interaktif inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-2 text-caption font-semibold text-primary-fg hover:opacity-95"
          >
            <Plus className="h-4 w-4" /> Tambah Produk
          </Link>
        }
      />

      <AdminProdukClient
        produkList={produkList}
        kategoriList={kategoriList}
        q={q}
        status={status}
        kategori={kategori}
        currentPage={currentPage}
        totalPages={totalPages}
        total={total}
        produkAktifTanpaFoto={produkAktifTanpaFoto}
      />
    </div>
  );
}