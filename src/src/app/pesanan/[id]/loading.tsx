import { Skeleton } from "@/components/ui/Skeleton";

export default function OrderDetailLoading() {
  return (
    <div className="max-w-4xl mx-auto px-4 py-6 md:py-8 space-y-6">
      <div className="space-y-2">
        <Skeleton className="h-4 w-40 rounded" />
        <div className="flex justify-between items-center">
          <Skeleton className="h-8 w-60 rounded-lg" />
          <Skeleton className="h-6 w-24 rounded-full" />
        </div>
      </div>

      <div className="p-6 rounded-xl border border-line bg-surface space-y-4">
        <Skeleton className="h-6 w-48 rounded" />
        <Skeleton className="h-14 w-full rounded-lg" />
        <div className="flex justify-center">
          <Skeleton className="w-56 h-56 rounded-xl" />
        </div>
        <Skeleton className="h-12 w-full rounded-[10px]" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2 space-y-4">
          <div className="p-4 rounded-xl border border-line bg-surface space-y-3">
            <Skeleton className="h-5 w-36 rounded" />
            <Skeleton className="h-12 w-full rounded" />
            <Skeleton className="h-12 w-full rounded" />
          </div>
        </div>
        <div>
          <div className="p-4 rounded-xl border border-line bg-surface space-y-3">
            <Skeleton className="h-5 w-32 rounded" />
            <Skeleton className="h-16 w-full rounded" />
          </div>
        </div>
      </div>
    </div>
  );
}
