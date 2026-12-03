import { notFound } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { AdminPetaniClient } from "./AdminPetaniClient";

export default async function AdminPetaniPage() {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== "ADMIN") {
    notFound();
  }

  const [petaniList, userSellerList] = await Promise.all([
    prisma.sellerProfile.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        user: { select: { name: true, email: true } },
        _count: { select: { products: true } },
      },
    }),
    prisma.user.findMany({
      where: { role: "SELLER" },
      select: { id: true, name: true, email: true, sellerProfile: { select: { id: true } } },
    }),
  ]);

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6">
      <AdminPageHeader
        judul="Katalog Petani"
        deskripsi="Kelola profil petani dan kebun pemasok pangan segar lokal."
      />
      <AdminPetaniClient petaniList={petaniList} userSellerList={userSellerList} />
    </div>
  );
}