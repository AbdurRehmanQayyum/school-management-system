import React from "react";
import { Skeleton } from "@/components/ui/skeleton";
export function LoadingSkeleton({
  rows = 6,
  columns = 4,
  variant = "table",
}: {
  rows?: number;
  columns?: number;
  variant?: "table" | "cards" | "compact";
}) {
  return (
    <div
      role="status"
      aria-label="Loading school data"
      aria-busy="true"
      className={
        variant === "compact"
          ? "min-h-10 w-48 space-y-2"
          : "min-w-0 space-y-4 rounded-xl border bg-card p-5"
      }
    >
      {variant === "compact" ? (
        <>
          <Skeleton className="h-5 w-40" />
          <Skeleton className="h-3 w-24" />
        </>
      ) : variant === "cards" ? (
        <div className="grid gap-4 sm:grid-cols-3">
          {Array.from({ length: 3 }, (_, i) => (
            <div key={i} className="min-h-32 space-y-4 rounded-xl border p-5">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-8 w-32" />
              <Skeleton className="h-3 w-20" />
            </div>
          ))}
        </div>
      ) : (
        <>
          <Skeleton className="h-6 w-44" />
          <div className="overflow-hidden">
            {Array.from({ length: rows }, (_, i) => (
              <div
                key={i}
                data-skeleton-row
                className="flex min-h-16 items-center gap-5 border-t py-3"
              >
                {Array.from({ length: columns }, (_, j) => (
                  <Skeleton
                    key={j}
                    className={
                      "h-4 min-w-0 " + (j === 0 ? "flex-[2]" : "flex-1")
                    }
                  />
                ))}
              </div>
            ))}
          </div>
        </>
      )}
      <span className="sr-only">Loading…</span>
    </div>
  );
}
export function WorkspaceSkeleton({ sidebar = false }: { sidebar?: boolean }) {
  return (
    <div
      data-route-skeleton
      className={
        sidebar ? "grid min-h-screen lg:grid-cols-[288px_1fr]" : "space-y-6"
      }
    >
      {sidebar && (
        <div className="hidden border-r bg-card p-6 lg:block">
          <Skeleton className="h-10 w-40" />
          <div className="mt-12 space-y-5">
            {Array.from({ length: 8 }, (_, i) => (
              <Skeleton key={i} className="h-9 w-full" />
            ))}
          </div>
        </div>
      )}
      <div className={sidebar ? "space-y-6 p-6" : "space-y-6"}>
        <div className="space-y-3">
          <Skeleton className="h-7 w-48" />
          <Skeleton className="h-4 max-w-96" />
        </div>
        <LoadingSkeleton variant="cards" />
        <LoadingSkeleton />
      </div>
    </div>
  );
}
