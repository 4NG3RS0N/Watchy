import { useRef } from 'react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { cn } from '../lib/utils';
import { ChevronLeftIcon, ChevronRightIcon } from './icons';
import { RowSkeleton } from './Skeleton';

interface RowProps {
  title: string;
  subtitle?: string;
  href?: string;
  children: ReactNode;
  loading?: boolean;
  skeletonCount?: number;
  className?: string;
}

export function Row({ title, subtitle, href, children, loading, skeletonCount = 7, className }: RowProps) {
  const trackRef = useRef<HTMLDivElement>(null);

  const scroll = (direction: 1 | -1) => {
    const track = trackRef.current;
    if (!track) return;
    track.scrollBy({ left: direction * track.clientWidth * 0.82, behavior: 'smooth' });
  };

  return (
    <section className={cn('mt-10 md:mt-14', className)} aria-labelledby={`row-${title.replace(/\s+/g, '-').toLowerCase()}`}>
      <div className="container-px flex items-end justify-between gap-4">
        <div className="min-w-0">
          <h2
            id={`row-${title.replace(/\s+/g, '-').toLowerCase()}`}
            className="text-lg font-bold tracking-tight text-white sm:text-xl"
          >
            {title}
          </h2>
          {subtitle ? <p className="mt-1 text-xs text-zinc-500">{subtitle}</p> : null}
        </div>
        {href ? (
          <Link
            to={href}
            className="shrink-0 rounded-lg px-2 py-1 text-xs font-semibold text-zinc-400 transition hover:bg-white/[0.05] hover:text-white"
          >
            View all
          </Link>
        ) : null}
      </div>

      <div className="group/row relative mt-4">
        <div
          ref={trackRef}
          className="no-scrollbar row-scroll container-px flex gap-3 overflow-x-auto pb-3 sm:gap-4"
        >
          {loading ? <RowSkeleton count={skeletonCount} /> : children}
        </div>

        <button
          type="button"
          onClick={() => scroll(-1)}
          aria-label={`Scroll ${title} left`}
          className="absolute left-1 top-[38%] hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-ink/85 text-white opacity-0 shadow-card backdrop-blur transition hover:bg-ink group-hover/row:opacity-100 focus-visible:opacity-100 md:flex"
        >
          <ChevronLeftIcon className="h-5 w-5" />
        </button>
        <button
          type="button"
          onClick={() => scroll(1)}
          aria-label={`Scroll ${title} right`}
          className="absolute right-1 top-[38%] hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-ink/85 text-white opacity-0 shadow-card backdrop-blur transition hover:bg-ink group-hover/row:opacity-100 focus-visible:opacity-100 md:flex"
        >
          <ChevronRightIcon className="h-5 w-5" />
        </button>
      </div>
    </section>
  );
}
