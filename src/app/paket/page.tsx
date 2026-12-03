import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { BundleCard } from "@/components/catalog/BundleCard";
import { Layers, ChevronRight } from "lucide-react";

export default async function BundlesPage() {
  const bundles = await prisma.bundle.findMany({
    where: { isAvailable: true },
    include: {
      items: true,
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 space-y-6">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-1.5 text-caption text-text-muted overflow-x-auto whitespace-nowrap py-1">
        <Link href="/" className="hover:text-primary transition-colors">
          Beranda
        </Link>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="text-text-main font-medium">Paket Hemat Masak</span>
      </nav>

      <div>
        <h1 className="text-h1 text-text-main flex items-center gap-2">
          <Layers className="w-6 h-6 text-primary" />
          Paket Hemat Masak
        </h1>
        <p className="text-body text-text-muted mt-1">
          Kombinasi bahan segar untuk sekali masak dengan harga lebih hemat dibanding membeli satuan.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
        {bundles.map((bundle) => (
          <BundleCard
            key={bundle.id}
            id={bundle.id}
            name={bundle.name}
            slug={bundle.slug}
            description={bundle.description}
            price={bundle.price}
            originalPrice={bundle.originalPrice}
            imageUrl={bundle.imageUrl}
            itemCount={bundle.items.length}
          />
        ))}
      </div>
    </div>
  );
}
