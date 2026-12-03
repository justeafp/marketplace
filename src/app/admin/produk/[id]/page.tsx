import { notFound } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { FormProduk } from "../FormProduk";

export default async function AdminProdukEditPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== "ADMIN") {
    notFound();
  }

  const { id } = await params;

  const [produk, categories, sellers] = await Promise.all([
    prisma.product.findUnique({
      where: { id },
      include: {
        photos: { orderBy: { urutan: "asc" } },
        variants: {
          include: {
            _count: { select: { orderItems: true } },
          },
        },
      },
    }),
    prisma.category.findMany({ orderBy: { name: "asc" } }),
    prisma.sellerProfile.findMany({ where: { active: true }, orderBy: { farmName: "asc" } }),
  ]);

  if (!produk) {
    notFound();
  }

  const initialData = {
    id: produk.id,
    name: produk.name,
    slug: produk.slug,
    categoryId: produk.categoryId,
    sellerId: produk.sellerId,
    description: produk.description,
    storageInfo: produk.storageInfo,
    kataKunciFoto: produk.kataKunciFoto || "",
    harvestedAt: produk.harvestedAt.toISOString(),
    isPromo: produk.isPromo,
    promoPercent: produk.promoPercent,
    photos: produk.photos.map((p) => ({
      id: p.id,
      url: p.url,
      urutan: p.urutan,
      sumber: p.sumber,
      kreditNama: p.kreditNama,
      kreditUrl: p.kreditUrl,
      perluDicek: p.perluDicek,
    })),
    variants: produk.variants.map((v) => ({
      id: v.id,
      unit: v.unit,
      unitWeight: v.unitWeight,
      price: v.price,
      stock: v.stock,
      pernahDipesan: v._count.orderItems > 0,
    })),
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-6">
      <FormProduk initialData={initialData} categories={categories} sellers={sellers} />
    </div>
  );
}