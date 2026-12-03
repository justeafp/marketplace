import { Skeleton } from "@/components/ui/Skeleton";

export default function CheckoutLoading() {
  return (
    <div className="max-w-4xl mx-auto px-4 py-6 md:py-8 space-y-6">
      <Skeleton className="h-8 w-56 rounded-lg" />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2 space-y-4">
          <div className="p-4 rounded-xl border border-line bg-surface space-y-3">
            <Skeleton className="h-5 w-40 rounded" />
            <Skeleton className="h-12 w-full rounded-[10px]" />
          </div>
          <div className="p-4 rounded-xl border border-line bg-surface space-y-3">
            <Skeleton className="h-5 w-36 rounded" />
            <Skeleton className="h-10 w-full rounded-[10px]" />
          </div>
        </div>

        <div>
          <div className="p-4 rounded-xl border border-line bg-surface space-y-3">
            <Skeleton className="h-5 w-36 rounded" />
            <Skeleton className="h-4 w-full rounded" />
            <Skeleton className="h-4 w-full rounded" />
            <Skeleton className="h-11 w-full rounded-[10px] mt-4" />
          </div>
        </div>
      </div>
    </div>
  );
}
