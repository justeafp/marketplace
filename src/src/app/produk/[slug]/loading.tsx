import { Skeleton } from "@/components/ui/Skeleton";

export default function ProductDetailLoading() {
  return (
    <div className="max-w-6xl mx-auto px-4 py-6 md:py-8">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Gambar Produk Skeleton */}
        <div className="space-y-3">
          <Skeleton className="aspect-square w-full rounded-2xl" />
        </div>

        {/* Info Produk Skeleton */}
        <div className="space-y-6">
          <div className="space-y-2">
            <Skeleton className="h-4 w-28 rounded" />
            <Skeleton className="h-8 w-3/4 rounded-lg" />
            <Skeleton className="h-4 w-40 rounded" />
          </div>

          <Skeleton className="h-10 w-44 rounded-lg" />

          {/* Varian Selector Skeleton */}
          <div className="space-y-3 pt-4 border-t border-line">
            <Skeleton className="h-4 w-32 rounded" />
            <div className="flex gap-2">
              <Skeleton className="h-11 w-24 rounded-[10px]" />
              <Skeleton className="h-11 w-24 rounded-[10px]" />
            </div>
            <Skeleton className="h-12 w-full rounded-[10px] mt-4" />
          </div>

          {/* Deskripsi Skeleton */}
          <div className="space-y-2 pt-4 border-t border-line">
            <Skeleton className="h-5 w-32 rounded" />
            <Skeleton className="h-4 w-full rounded" />
            <Skeleton className="h-4 w-5/6 rounded" />
            <Skeleton className="h-4 w-4/6 rounded" />
          </div>
        </div>
      </div>
    </div>
  );
}
