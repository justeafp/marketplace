import { Skeleton } from "@/components/ui/Skeleton";

export default function BundleDetailLoading() {
  return (
    <div className="max-w-6xl mx-auto px-4 py-6 space-y-6">
      {/* Breadcrumb Skeleton */}
      <div className="py-1">
        <Skeleton className="h-4 w-64 rounded" />
      </div>

      {/* Main Bundle View Skeleton */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-10 items-start">
        <div className="relative aspect-[4/3] w-full rounded-2xl overflow-hidden border border-line">
          <Skeleton className="absolute inset-0 rounded-2xl" />
        </div>

        <div className="space-y-6">
          <div className="space-y-2">
            <Skeleton className="h-4 w-36 rounded" />
            <Skeleton className="h-8 w-3/4 rounded-lg" />
            <Skeleton className="h-4 w-full rounded" />
            <Skeleton className="h-4 w-2/3 rounded" />
          </div>

          <div className="p-4 rounded-xl border border-line space-y-3">
            <div className="flex items-baseline justify-between border-b border-line pb-3">
              <Skeleton className="h-4 w-32 rounded" />
              <Skeleton className="h-4 w-28 rounded" />
            </div>
            <div className="flex items-baseline justify-between pt-1">
              <Skeleton className="h-5 w-36 rounded" />
              <Skeleton className="h-7 w-28 rounded" />
            </div>
            <Skeleton className="h-12 w-full rounded-[10px] mt-2" />
          </div>
        </div>
      </div>

      {/* Rincian Isi Paket Skeleton */}
      <section className="pt-6 border-t border-line space-y-4">
        <div className="space-y-2">
          <Skeleton className="h-6 w-72 rounded-lg" />
          <Skeleton className="h-4 w-96 max-w-full rounded" />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="p-3 rounded-xl border border-line flex items-center gap-3"
            >
              <Skeleton className="w-16 h-16 rounded-lg shrink-0" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-3 w-20 rounded" />
                <Skeleton className="h-4 w-3/4 rounded" />
                <Skeleton className="h-3 w-24 rounded" />
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
