import { Skeleton } from "./ui";

export function PageSkeleton({ variant = "dashboard" }: { variant?: "dashboard" | "table" }) {
  return (
    <div className="mx-auto max-w-[1320px] px-page pb-16 pt-8 md:pt-14" aria-busy="true" aria-label="Carregando">
      <Skeleton className="h-14 w-64 rounded-[16px]" />
      <Skeleton className="mt-4 h-4 w-[min(420px,80%)]" />
      {variant === "table" ? (
        <div className="mt-10">
          <Skeleton className="h-10 w-[min(560px,100%)] rounded-full" />
          <div className="mt-12 grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
            {Array.from({ length: 12 }).map((_, i) => (
              <Skeleton key={i} className="aspect-[9/16] rounded-[20px]" />
            ))}
          </div>
        </div>
      ) : (
        <>
          <div className="mt-12 grid grid-cols-2 gap-4 xl:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-28 rounded-[20px]" />
            ))}
          </div>
          <div className="mt-12 grid gap-10 xl:grid-cols-[1.5fr_1fr]">
            <Skeleton className="h-96 rounded-[20px]" />
            <div className="space-y-3">
              <Skeleton className="h-32 rounded-[20px]" />
              <Skeleton className="h-32 rounded-[20px]" />
              <Skeleton className="h-32 rounded-[20px]" />
            </div>
          </div>
        </>
      )}
    </div>
  );
}
