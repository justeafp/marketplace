import { Skeleton } from "@/components/ui/Skeleton";

export default function PaketLoading() {
  return (
    <div className="max-w-6xl mx-auto px-4 py-6 space-y-6">
      <div className="space-y-1">
        <Skeleton className="h-8 w-48 rounded-lg" />
        <Skeleton className="h-4 w-72 rounded" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="flex flex-col space-y-3 rounded-xl border border-line bg-surface p-3">
            <Skeleton className="aspect-[4/3] w-full rounded-lg" />
            <Skeleton className="h-5 w-3/4 rounded" />
            <Skeleton className="h-4 w-full rounded" />
            <Skeleton className="h-6 w-1/2 rounded" />
            <Skeleton className="h-10 w-full rounded-[10px]" />
          </div>
        ))}
      </div>
    </div>
  );
}
