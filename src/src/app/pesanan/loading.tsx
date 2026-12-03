import { Skeleton } from "@/components/ui/Skeleton";

export default function OrderListLoading() {
  return (
    <div className="max-w-4xl mx-auto px-4 py-6 md:py-8 space-y-6">
      <div className="space-y-2">
        <Skeleton className="h-8 w-44 rounded-lg" />
        <Skeleton className="h-4 w-72 rounded" />
      </div>

      <div className="space-y-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="p-4 rounded-xl border border-line bg-surface space-y-3">
            <div className="flex justify-between items-center pb-3 border-b border-line">
              <Skeleton className="h-5 w-36 rounded" />
              <Skeleton className="h-6 w-28 rounded-full" />
            </div>
            <Skeleton className="h-5 w-60 rounded" />
            <Skeleton className="h-4 w-40 rounded" />
            <div className="flex justify-between items-center pt-3 border-t border-line">
              <Skeleton className="h-6 w-24 rounded" />
              <Skeleton className="h-9 w-28 rounded-[10px]" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
