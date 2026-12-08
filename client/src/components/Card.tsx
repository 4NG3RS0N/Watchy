import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthProvider';
import { useLibrary } from '../context/LibraryProvider';
import { detailPath, img } from '../lib/tmdb';
import type { CardData } from '../lib/tmdb';
import { cn } from '../lib/utils';
import { CheckIcon, EyeIcon, PlayIcon, PlusIcon, StarIcon } from './icons';
import { Spinner } from './States';

interface CardProps {
  data: CardData;
  rank?: number;
  episodeInfo?: string;
  recentlyAdded?: boolean;
  progress?: number;
  fluid?: boolean;
  hrefOverride?: string;
  className?: string;
}

export function Card({ data, rank, episodeInfo, recentlyAdded, progress, fluid, hrefOverride, className }: CardProps) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { get, toggleWatchlist, toggleWatched, pendingKey } = useLibrary();

  const href = hrefOverride ?? detailPath(data.mediaType, data.id);
  const libraryItem = get(data.id, data.mediaType);
  const inWatchlist = libraryItem?.status === 'watchlist';
  const isWatched = libraryItem?.status === 'watched';
  const pending = pendingKey === `${data.mediaType}:${data.id}`;
  const typeLabel = data.mediaType === 'tv' ? 'Show' : 'Movie';
  const poster = img(data.posterPath, 'w342');
  const showProgress = typeof progress === 'number' && progress > 0;

  const goToLogin = (intent: 'watchlist' | 'watched') => {
    navigate(`/login?returnTo=${encodeURIComponent(`${href}?intent=${intent}`)}`);
  };

  const handlePlay = () => {
    navigate(`${href}?play=true`);
  };

  const handleWatchlist = () => {
    if (!user) return goToLogin('watchlist');
    void toggleWatchlist(data);
  };

  const handleWatched = () => {
    if (!user) return goToLogin('watched');
    void toggleWatched(data);
  };

  return (
    <div
      className={cn(
        'group/card relative',
        fluid ? 'w-full' : rank ? 'w-[176px] shrink-0 sm:w-[194px] lg:w-[208px]' : 'w-[144px] shrink-0 sm:w-[160px] lg:w-[176px]',
        className
      )}
    >
      {typeof rank === 'number' ? (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -left-1 top-1/2 -translate-y-1/2 select-none text-[104px] font-black leading-none tracking-tighter text-transparent [-webkit-text-stroke:2px_rgba(255,255,255,0.16)] sm:text-[124px]"
        >
          {rank}
        </span>
      ) : null}

      <div className={cn('relative z-10', rank ? 'pl-9 sm:pl-11' : undefined)}>
        <div className="relative aspect-[2/3] overflow-hidden rounded-xl bg-surface2 shadow-card transition-all duration-300 ease-out group-hover/card:scale-[1.03] group-hover/card:shadow-glow">
          <Link to={href} className="absolute inset-0" aria-label={`${data.title}${data.year ? ` (${data.year})` : ''}`}>
            {poster ? (
              <img
                src={poster}
                alt={data.title}
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover"
              />
            ) : (
              <span className="flex h-full w-full flex-col justify-between bg-gradient-to-br from-surface2 via-surface to-ink p-3">
                <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-zinc-600">Watchy</span>
                <span className="line-clamp-3 text-sm font-semibold text-zinc-300">{data.title}</span>
              </span>
            )}
            <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/5 to-transparent opacity-0 transition-opacity duration-300 group-hover/card:opacity-100" />
            {recentlyAdded ? (
              <span className="absolute left-2 top-2 rounded-full bg-accent px-2 py-1 text-[9px] font-bold uppercase leading-none tracking-wide text-white shadow">
                Recently added
              </span>
            ) : null}
            {episodeInfo ? (
              <span className="absolute bottom-2 left-2 rounded-md bg-black/80 px-2 py-1 text-[10px] font-semibold leading-none text-white backdrop-blur">
                {episodeInfo}
              </span>
            ) : null}
            {showProgress ? (
              <span className="absolute inset-x-0 bottom-0 h-1 bg-black/60">
                <span
                  className="block h-full bg-accent"
                  style={{ width: `${Math.round(Math.min(progress, 1) * 100)}%` }}
                />
              </span>
            ) : null}
          </Link>

          <div className="pointer-events-none absolute inset-x-2 bottom-2 hidden translate-y-2 items-center justify-center gap-1.5 opacity-0 transition-all duration-200 focus-within:pointer-events-auto focus-within:translate-y-0 focus-within:opacity-100 group-hover/card:pointer-events-auto group-hover/card:translate-y-0 group-hover/card:opacity-100 sm:flex">
            <button
              type="button"
              onClick={handlePlay}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-white px-3 text-xs font-bold text-ink transition hover:bg-zinc-200"
              aria-label={`Play ${data.title}`}
            >
              <PlayIcon className="h-3.5 w-3.5" />
              Play
            </button>
            <button
              type="button"
              onClick={handleWatchlist}
              disabled={pending}
              className={cn(
                'inline-flex h-9 w-9 items-center justify-center rounded-lg border backdrop-blur transition',
                inWatchlist
                  ? 'border-accent bg-accent text-white'
                  : 'border-white/20 bg-black/60 text-white hover:border-white/50'
              )}
              aria-label={inWatchlist ? `Remove ${data.title} from watchlist` : `Add ${data.title} to watchlist`}
              aria-pressed={inWatchlist}
            >
              {pending ? <Spinner className="h-4 w-4" /> : inWatchlist ? <CheckIcon className="h-4 w-4" /> : <PlusIcon className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={handleWatched}
              disabled={pending}
              className={cn(
                'inline-flex h-9 w-9 items-center justify-center rounded-lg border backdrop-blur transition',
                isWatched
                  ? 'border-accent bg-accent text-white'
                  : 'border-white/20 bg-black/60 text-white hover:border-white/50'
              )}
              aria-label={isWatched ? `Mark ${data.title} as unwatched` : `Mark ${data.title} as watched`}
              aria-pressed={isWatched}
            >
              <EyeIcon className="h-4 w-4" />
            </button>
          </div>
        </div>

        <Link to={href} className="mt-3 block">
          <h3 className="truncate text-sm font-semibold text-zinc-100 transition group-hover/card:text-white">
            {data.title}
          </h3>
          <p className="mt-1 flex items-center gap-1.5 truncate text-xs text-zinc-500">
            {data.rating ? (
              <>
                <StarIcon className="h-3 w-3 shrink-0 text-accent" />
                <span className="font-medium text-zinc-300">{data.rating.toFixed(1)}</span>
                <span aria-hidden="true">·</span>
              </>
            ) : null}
            {data.year ? (
              <>
                <span>{data.year}</span>
                <span aria-hidden="true">·</span>
              </>
            ) : null}
            <span>{typeLabel}</span>
          </p>
        </Link>
      </div>
    </div>
  );
}
