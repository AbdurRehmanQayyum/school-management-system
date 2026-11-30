import { Skeleton } from "@/components/ui/skeleton";

export function LoadingSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div
      role="status"
      aria-label="Loading school data"
      className="space-y-4 rounded-xl border bg-card p-6"
    >
      <Skeleton className="mb-6 h-7 w-44" />
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className="flex gap-6">
          <Skeleton className="h-11 flex-1" />
          <Skeleton className="h-11 flex-1" />
          <Skeleton className="hidden h-11 flex-1 sm:block" />
        </div>
      ))}
      <span className="sr-only">Loading…</span>
    </div>
  );
}
