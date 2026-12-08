import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Seo } from '../components/Seo';
import { Card } from '../components/Card';
import { EmptyState, ErrorState, Spinner } from '../components/States';
import { BookmarkIcon, ClockIcon, EyeIcon, PlayIcon, TrashIcon } from '../components/icons';
import { useLibrary } from '../context/LibraryProvider';
import { api } from '../lib/api';
import { img, libraryToCard, playPath } from '../lib/tmdb';
import { cn, formatLongDate } from '../lib/utils';

type Tab = 'continue' | 'watchlist' | 'watched' | 'history';

const TABS: Array<{ value: Tab; label: string }> = [
  { value: 'continue', label: 'Continue watching' },
  { value: 'watchlist', label: 'Watchlist' },
  { value: 'watched', label: 'Watched' },
  { value: 'history', label: 'History' },
];

export function LibraryPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab = searchParams.get('tab');
  const tab: Tab = rawTab === 'watchlist' || rawTab === 'watched' || rawTab === 'history' ? rawTab : 'continue';
  const { items, isLoading, error, remove, refresh, pendingKey } = useLibrary();

  const historyQuery = useQuery({
    queryKey: ['history'],
    queryFn: () => api.history(60),
    enabled: tab === 'history',
  });

  const continueWatching = items.filter((item) => item.status === 'watching');
  const watchlist = items.filter((item) => item.status === 'watchlist');
  const watched = items.filter((item) => item.status === 'watched');
  const activeItems = tab === 'continue' ? continueWatching : tab === 'watchlist' ? watchlist : tab === 'watched' ? watched : [];

  const setTab = (next: Tab) => {
    const params = new URLSearchParams(searchParams);
    params.set('tab', next);
    setSearchParams(params);
  };

  const copy: Record<Exclude<Tab, 'history'>, { title: string; message: string; icon: JSX.Element }> = {
    continue: {
      title: 'Nothing in progress yet',
      message: 'Open a movie or episode and Watchy will remember where you left off.',
      icon: <PlayIcon className="h-5 w-5" />,
    },
    watchlist: {
      title: 'Your watchlist is empty',
      message: 'Tap the + on any poster to save something for later.',
      icon: <BookmarkIcon className="h-5 w-5" />,
    },
    watched: {
      title: 'Nothing marked watched',
      message: 'Titles you finish will show up here.',
      icon: <EyeIcon className="h-5 w-5" />,
    },
  };

  return (
    <>
      <Seo title="My Library" description="Your Watchy watchlist, watched titles and viewing history." path="/library" noindex />

      <div className="container-px pt-24 sm:pt-28">
        <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-accent">Your space</p>
        <h1 className="mt-2 text-3xl font-black tracking-tight text-white sm:text-4xl">My Library</h1>
        <p className="mt-2 text-sm text-zinc-400">
          Continue watching, saved titles and everything you have opened — all in one place.
        </p>

        <div className="mt-6 flex flex-wrap gap-2">
          {TABS.map((entry) => {
            const count =
              entry.value === 'continue'
                ? continueWatching.length
                : entry.value === 'watchlist'
                  ? watchlist.length
                  : entry.value === 'watched'
                    ? watched.length
                    : undefined;
            return (
              <button
                key={entry.value}
                type="button"
                onClick={() => setTab(entry.value)}
                aria-pressed={tab === entry.value}
                className={cn(
                  'rounded-full border px-4 py-2 text-xs font-semibold transition',
                  tab === entry.value
                    ? 'border-white bg-white text-ink'
                    : 'border-white/10 bg-white/[0.04] text-zinc-400 hover:border-white/25 hover:text-white'
                )}
              >
                {entry.label}
                {typeof count === 'number' ? <span className="ml-1.5 opacity-60">{count}</span> : null}
              </button>
            );
          })}
        </div>

        <div className="mt-8">
          {tab === 'history' ? (
            historyQuery.isLoading ? (
              <div className="flex justify-center py-16">
                <Spinner />
              </div>
            ) : historyQuery.isError ? (
              <ErrorState
                title="History unavailable"
                message={(historyQuery.error as Error).message}
                onRetry={() => void historyQuery.refetch()}
              />
            ) : (historyQuery.data?.items ?? []).length === 0 ? (
              <EmptyState
                icon={<ClockIcon className="h-5 w-5" />}
                title="No viewing history yet"
                message="Every time you open the player, it is recorded here."
              >
                <Link to="/browse/movie" className="btn-secondary">
                  Browse movies
                </Link>
              </EmptyState>
            ) : (
              <ul className="divide-y divide-white/10 overflow-hidden rounded-2xl border border-white/10 bg-surface">
                {(historyQuery.data?.items ?? []).map((event) => (
                  <li key={event.id} className="flex items-center gap-3 p-3 sm:gap-4 sm:p-4">
                    <Link
                      to={playPath(event.mediaType, event.tmdbId, event.season ?? 1, event.episode ?? 1)}
                      className="h-16 w-11 shrink-0 overflow-hidden rounded-md bg-surface2"
                    >
                      {event.posterPath ? (
                        <img src={img(event.posterPath, 'w92')} alt="" loading="lazy" className="h-full w-full object-cover" />
                      ) : null}
                    </Link>
                    <div className="min-w-0 flex-1">
                      <Link to={`/${event.mediaType}/${event.tmdbId}`} className="block truncate text-sm font-semibold text-white hover:underline">
                        {event.title}
                      </Link>
                      <p className="mt-0.5 text-xs text-zinc-500">
                        {event.mediaType === 'tv' ? `S${event.season ?? 1} E${event.episode ?? 1} · ` : 'Movie · '}
                        {formatLongDate(event.createdAt)}
                      </p>
                    </div>
                    <Link
                      to={playPath(event.mediaType, event.tmdbId, event.season ?? 1, event.episode ?? 1)}
                      className="btn-ghost px-3 py-2 text-xs"
                    >
                      <PlayIcon className="h-3.5 w-3.5" />
                      Play
                    </Link>
                  </li>
                ))}
              </ul>
            )
          ) : isLoading ? (
            <div className="flex justify-center py-16">
              <Spinner />
            </div>
          ) : error ? (
            <ErrorState title="Library unavailable" message={error.message} onRetry={() => void refresh()} />
          ) : activeItems.length === 0 ? (
            <EmptyState
              icon={copy[tab].icon}
              title={copy[tab].title}
              message={copy[tab].message}
            >
              <Link to="/browse/movie" className="btn-secondary">
                Find something to watch
              </Link>
            </EmptyState>
          ) : (
            <div className="grid grid-cols-3 gap-x-3 gap-y-8 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7">
              {activeItems.map((item) => (
                <div key={item.id} className="group/library relative">
                  <Card
                    data={libraryToCard(item)}
                    fluid
                    hrefOverride={
                      tab === 'continue'
                        ? playPath(item.mediaType, item.tmdbId, item.season, item.episode)
                        : undefined
                    }
                    episodeInfo={tab === 'continue' && item.mediaType === 'tv' ? `S${item.season} E${item.episode}` : undefined}
                    progress={tab === 'continue' ? item.progress : undefined}
                  />
                  <button
                    type="button"
                    onClick={() => void remove(item.id)}
                    disabled={pendingKey === item.id}
                    aria-label={`Remove ${item.title} from library`}
                    className="absolute right-1 top-1 z-20 flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-ink/85 text-zinc-300 opacity-0 backdrop-blur transition hover:bg-accent hover:text-white focus-visible:opacity-100 group-hover/library:opacity-100"
                  >
                    {pendingKey === item.id ? <Spinner className="h-3.5 w-3.5" /> : <TrashIcon className="h-3.5 w-3.5" />}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
