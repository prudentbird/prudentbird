import { Skeleton } from "~/components/ui/skeleton";

/** Mirrors PostCard's layout box for box, so results drop in without a shift. */
export function ResultSkeleton() {
  return (
    <div
      role="status"
      aria-label="Fetching the post"
      className="mt-6 animate-in fade-in duration-300"
    >
      <div className="flex items-center gap-3">
        <Skeleton className="size-10 rounded-full" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-3.5 w-20" />
        </div>
        <Skeleton className="size-11 rounded-full" />
        <Skeleton className="size-11 rounded-full" />
      </div>
      <div className="mt-3 space-y-2">
        <Skeleton className="h-3.5 w-full" />
        <Skeleton className="h-3.5 w-2/3" />
      </div>
      <div className="mt-5 overflow-hidden rounded-2xl border bg-card">
        <Skeleton className="aspect-[4/5] max-h-[70svh] w-full rounded-none sm:aspect-video" />
        <div className="flex items-center gap-2 p-2">
          <Skeleton className="h-11 w-20 rounded-full" />
          <Skeleton className="h-11 w-20 rounded-full" />
          <Skeleton className="hidden h-11 w-20 rounded-full sm:block" />
          <div className="flex-1" />
          <Skeleton className="size-11 rounded-full" />
          <Skeleton className="h-11 w-28 rounded-full" />
        </div>
      </div>
    </div>
  );
}
