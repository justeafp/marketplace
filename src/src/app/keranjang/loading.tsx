import { Skeleton } from "@/components/ui/Skeleton";

export default function CartLoading() {
  return (
    <div className="max-w-4xl mx-auto px-4 py-6 md:py-8 space-y-6">
      <Skeleton className="h-8 w-48 rounded-lg" />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2 space-y-3">
          {Array.from({ length: 2 }).map((_, i) => (
            <div key={i} className="flex gap-3 p-3.5 rounded-xl border border-line bg-surface">
              <Skeleton className="w-16 h-16 rounded-lg shrink-0" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-3/4 rounded" />
                <Skeleton className="h-4 w-1/3 rounded" />
              </div>
            </div>
          ))}
        </div>

        <div>
          <div className="p-4 rounded-xl border border-line bg-surface space-y-3">
            <Skeleton className="h-5 w-32 rounded" />
            <Skeleton className="h-4 w-full rounded" />
            <Skeleton className="h-4 w-full rounded" />
            <Skeleton className="h-11 w-full rounded-[10px] mt-4" />
          </div>
        </div>
      </div>
    </div>
  );
}
