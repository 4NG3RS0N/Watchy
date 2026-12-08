import { cn } from '../lib/utils';

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('skeleton', className)} aria-hidden="true" />;
}

export function CardSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn('w-[140px] shrink-0 sm:w-[160px] lg:w-[176px]', className)}>
      <Skeleton className="aspect-[2/3] w-full rounded-xl" />
      <Skeleton className="mt-3 h-3.5 w-4/5" />
      <Skeleton className="mt-2 h-3 w-3/5" />
    </div>
  );
}

export function CardGridSkeleton({ count = 18 }: { count?: number }) {
  return (
    <div className="grid grid-cols-3 gap-x-4 gap-y-8 sm:grid-cols-4 lg:grid-cols-6 xl:grid-cols-7">
      {Array.from({ length: count }).map((_, index) => (
        <CardSkeleton key={index} className="w-full" />
      ))}
    </div>
  );
}

export function RowSkeleton({ count = 7 }: { count?: number }) {
  return (
    <div className="flex gap-4 overflow-hidden">
      {Array.from({ length: count }).map((_, index) => (
        <CardSkeleton key={index} />
      ))}
    </div>
  );
}

export function HeroSkeleton() {
  return (
    <div className="relative h-[78vh] min-h-[560px] w-full overflow-hidden bg-surface">
      <Skeleton className="absolute inset-0 rounded-none" />
      <div className="container-px relative flex h-full flex-col justify-end pb-16">
        <Skeleton className="h-4 w-40" />
        <Skeleton className="mt-5 h-12 w-2/3 max-w-xl" />
        <Skeleton className="mt-4 h-4 w-56" />
        <Skeleton className="mt-4 h-4 w-full max-w-lg" />
        <Skeleton className="mt-2 h-4 w-3/4 max-w-md" />
        <div className="mt-7 flex gap-3">
          <Skeleton className="h-11 w-32 rounded-xl" />
          <Skeleton className="h-11 w-32 rounded-xl" />
        </div>
      </div>
    </div>
  );
}

export function DetailSkeleton() {
  return (
    <div>
      <div className="relative h-[46vh] min-h-[320px] w-full">
        <Skeleton className="absolute inset-0 rounded-none" />
      </div>
      <div className="container-px -mt-28 relative flex gap-6">
        <Skeleton className="hidden aspect-[2/3] w-48 shrink-0 rounded-xl sm:block" />
        <div className="flex-1 space-y-3 pt-10">
          <Skeleton className="h-9 w-2/3" />
          <Skeleton className="h-4 w-1/3" />
          <Skeleton className="h-4 w-full max-w-2xl" />
          <Skeleton className="h-4 w-5/6 max-w-2xl" />
          <div className="flex gap-3 pt-3">
            <Skeleton className="h-11 w-28 rounded-xl" />
            <Skeleton className="h-11 w-32 rounded-xl" />
          </div>
        </div>
      </div>
    </div>
  );
}
