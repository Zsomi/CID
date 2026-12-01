import { Skeleton } from "@/components/ui/skeleton";

export default function AuthLoading() {
  return (
    <div
      role="status"
      aria-label="Bejelentkezési oldal betöltése"
      className="flex min-h-screen items-center justify-center px-4 py-10"
    >
      <span className="sr-only">Bejelentkezési oldal betöltése…</span>
      <div className="panel grid w-full max-w-5xl overflow-hidden md:grid-cols-2">
        <section className="space-y-6 border-b border-border p-8 md:border-r md:border-b-0 md:p-10">
          <div className="flex items-center gap-4">
            <Skeleton className="size-16 shrink-0 rounded-full" />
            <div className="space-y-2">
              <Skeleton className="h-7 w-20" />
              <Skeleton className="h-3 w-48 max-w-full" />
            </div>
          </div>
          <Skeleton className="h-7 w-60 max-w-full" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-4 w-5/6" />
          <Skeleton className="h-16 w-full" />
        </section>
        <section className="space-y-5 p-8 md:p-10">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-6 w-36" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </section>
      </div>
    </div>
  );
}
