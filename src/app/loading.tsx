import { Skeleton } from "@/components/ui/Skeleton";

export default function HomeLoading() {
  return (
    <div className="max-w-6xl mx-auto px-4 py-6 space-y-8">
      {/* Header Belanja Skeleton */}
      <section className="hidden md:block space-y-3">
        <Skeleton className="h-11 w-full rounded-[10px]" />
        <Skeleton className="h-14 w-full rounded-xl" />
      </section>

      {/* Kategori Skeleton */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <Skeleton className="h-7 w-36 rounded-md" />
          <Skeleton className="h-5 w-20 rounded-md" />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-[72px] rounded-xl" />
          ))}
        </div>
      </section>

      {/* Panen Hari Ini Skeleton */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <Skeleton className="h-7 w-40 rounded-md" />
          <Skeleton className="h-5 w-24 rounded-md" />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="flex flex-col space-y-2 rounded-xl border border-line bg-surface p-3">
              <Skeleton className="aspect-square w-full rounded-lg" />
              <Skeleton className="h-4 w-3/4 rounded" />
              <Skeleton className="h-3 w-1/2 rounded" />
              <Skeleton className="h-6 w-full rounded-[10px] mt-2" />
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
