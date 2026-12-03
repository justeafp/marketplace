import { notFound } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { FormProduk } from "../FormProduk";

export default async function AdminProdukBaruPage() {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== "ADMIN") {
    notFound();
  }

  const [categories, sellers] = await Promise.all([
    prisma.category.findMany({ orderBy: { name: "asc" } }),
    prisma.sellerProfile.findMany({ where: { active: true }, orderBy: { farmName: "asc" } }),
  ]);

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6">
      <FormProduk categories={categories} sellers={sellers} />
    </div>
  );
}