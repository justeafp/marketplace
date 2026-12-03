import { notFound } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { AdminUsersClient } from "./AdminUsersClient";

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; role?: string; page?: string }>;
}) {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== "ADMIN") {
    notFound();
  }

  const { q = "", role = "semua", page = "1" } = await searchParams;
  const currentPage = Math.max(1, parseInt(page, 10) || 1);
  const pageSize = 20;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const where: any = {};
  if (q.trim()) {
    where.OR = [
      { name: { contains: q.trim() } },
      { email: { contains: q.trim() } },
    ];
  }
  if (role !== "semua") {
    where.role = role;
  }

  const [total, users] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      skip: (currentPage - 1) * pageSize,
      take: pageSize,
      orderBy: { createdAt: "desc" },
      include: {
        sellerProfile: { select: { farmName: true } },
        _count: { select: { orders: true, addresses: true } },
      },
    }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6">
      <AdminPageHeader
        judul="Manajemen Pengguna"
        deskripsi="Kelola akun pengguna, hak akses peran (Role), serta informasi profil."
      />

      <AdminUsersClient
        users={users}
        q={q}
        role={role}
        currentPage={currentPage}
        totalPages={totalPages}
        total={total}
        currentAdminId={session.user.id}
      />
    </div>
  );
}