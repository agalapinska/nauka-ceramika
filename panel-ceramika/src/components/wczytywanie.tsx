import { Skeleton } from "@/components/ui/skeleton";

/** Skeleton tabeli: nagłówek + pulsujące wiersze. Zamiennik tekstu „Ładowanie…". */
export function SkeletonTabeli({ wiersze = 4 }: { wiersze?: number }) {
  return (
    <div className="space-y-3 py-2">
      <Skeleton className="h-4 w-1/3" />
      {Array.from({ length: wiersze }).map((_, i) => (
        <div key={i} className="flex items-center gap-3">
          <Skeleton className="size-8 rounded-full" />
          <Skeleton className="h-4 flex-1" />
          <Skeleton className="h-4 w-16" />
          <Skeleton className="h-4 w-10" />
        </div>
      ))}
    </div>
  );
}

/** Skeleton siatki kart (pulpit, galeria, kafelki). */
export function SkeletonKart({ ile = 3 }: { ile?: number }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: ile }).map((_, i) => (
        <div key={i} className="space-y-3 rounded-xl border p-4">
          <Skeleton className="h-4 w-2/3" />
          <Skeleton className="h-8 w-1/3" />
          <Skeleton className="h-3 w-full" />
        </div>
      ))}
    </div>
  );
}
