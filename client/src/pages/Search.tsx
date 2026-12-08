import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useInfiniteQuery } from '@tanstack/react-query';
import { Seo } from '../components/Seo';
import { Card } from '../components/Card';
import { CardGridSkeleton } from '../components/Skeleton';
import { EmptyState, ErrorState, Spinner } from '../components/States';
import { SearchIcon, CloseIcon } from '../components/icons';
import { useInfiniteScroll, useRecentSearches } from '../hooks';
import { tmdbApi, toCardData } from '../lib/tmdb';
import type { MediaType } from '../lib/tmdb';
import { cn } from '../lib/utils';

type TypeFilter = 'all' | MediaType;

const TABS: Array<{ value: TypeFilter; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'movie', label: 'Movies' },
  { value: 'tv', label: 'Shows' },
];

export function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const q = (searchParams.get('q') ?? '').trim();
  const rawType = searchParams.get('type');
  const typeFilter: TypeFilter = rawType === 'movie' || rawType === 'tv' ? rawType : 'all';
  const [input, setInput] = useState(q);
  const { recent, add, clear } = useRecentSearches();

  useEffect(() => {
    setInput(q);
    if (q) add(q);
  }, [q, add]);

  const apiType = typeFilter === 'all' ? 'multi' : typeFilter;
  const query = useInfiniteQuery({
    queryKey: ['search-page', q, typeFilter],
    queryFn: ({ pageParam }) => tmdbApi.search(q, apiType, pageParam),
    initialPageParam: 1,
    enabled: q.length > 0,
    getNextPageParam: (lastPage) =>
      lastPage.page < Math.min(lastPage.total_pages || 1, 500) ? lastPage.page + 1 : undefined,
  });

  const results = (query.data?.pages ?? []).flatMap((page) => page.results);
  const visible = results.filter((item) =>
    typeFilter === 'all' ? item.media_type === 'movie' || item.media_type === 'tv' : true
  );

  const sentinelRef = useInfiniteScroll(() => {
    if (query.hasNextPage && !query.isFetchingNextPage) void query.fetchNextPage();
  }, Boolean(query.hasNextPage));

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const next = new URLSearchParams();
    const trimmed = input.trim();
    if (trimmed) next.set('q', trimmed);
    if (typeFilter !== 'all') next.set('type', typeFilter);
    setSearchParams(next);
    if (trimmed) add(trimmed);
  };

  const changeType = (nextType: TypeFilter) => {
    const next = new URLSearchParams(searchParams);
    if (nextType === 'all') next.delete('type');
    else next.set('type', nextType);
    setSearchParams(next);
  };

  return (
    <>
      <Seo
        title={q ? `Search results for ${q}` : 'Search movies and shows'}
        description="Search Watchy for movies and TV shows."
        path="/search"
        noindex
      />

      <div className="container-px pt-24 sm:pt-28">
        <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-accent">Search</p>
        <h1 className="mt-2 text-3xl font-black tracking-tight text-white sm:text-4xl">
          {q ? <>Results for “{q}”</> : 'Find something to watch'}
        </h1>

        <form onSubmit={submit} role="search" className="mt-6 flex gap-2">
          <div className="relative flex-1">
            <SearchIcon className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
            <input
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Search movies and TV shows"
              className="field pl-11 pr-10"
              aria-label="Search movies and TV shows"
              type="search"
              autoComplete="off"
            />
            {input ? (
              <button
                type="button"
                onClick={() => {
                  setInput('');
                  setSearchParams({});
                }}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-zinc-500 hover:bg-white/10 hover:text-white"
              >
                <CloseIcon className="h-4 w-4" />
              </button>
            ) : null}
          </div>
          <button type="submit" className="btn-primary px-5">
            Search
          </button>
        </form>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          {TABS.map((tab) => (
            <button
              key={tab.value}
              type="button"
              onClick={() => changeType(tab.value)}
              aria-pressed={typeFilter === tab.value}
              className={cn(
                'rounded-full border px-3.5 py-1.5 text-xs font-semibold transition',
                typeFilter === tab.value
                  ? 'border-white bg-white text-ink'
                  : 'border-white/10 bg-white/[0.04] text-zinc-400 hover:border-white/25 hover:text-white'
              )}
            >
              {tab.label}
            </button>
          ))}
          {recent.length ? (
            <button
              type="button"
              onClick={clear}
              className="ml-auto text-xs font-medium text-zinc-500 transition hover:text-white"
            >
              Clear recent searches
            </button>
          ) : null}
        </div>

        {!q ? (
          <div className="mt-10">
            {recent.length ? (
              <div className="max-w-xl">
                <h2 className="text-sm font-semibold text-white">Recent searches</h2>
                <div className="mt-3 flex flex-wrap gap-2">
                  {recent.map((entry) => (
                    <button
                      key={entry}
                      type="button"
                      onClick={() => {
                        setInput(entry);
                        const next = new URLSearchParams(searchParams);
                        next.set('q', entry);
                        setSearchParams(next);
                      }}
                      className="chip"
                    >
                      {entry}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <EmptyState
                icon={<SearchIcon className="h-5 w-5" />}
                title="Start with a title, a genre or a mood"
                message="Try “Dune”, “Succession” or “Studio Ghibli”. Results cover movies and TV shows only."
              />
            )}
          </div>
        ) : query.isLoading ? (
          <div className="mt-8">
            <CardGridSkeleton count={14} />
          </div>
        ) : query.isError ? (
          <div className="mt-8">
            <ErrorState
              title="Search is unavailable"
              message={(query.error as Error).message}
              onRetry={() => void query.refetch()}
            />
          </div>
        ) : visible.length === 0 ? (
          <div className="mt-8">
            <EmptyState
              icon={<SearchIcon className="h-5 w-5" />}
              title="No results found"
              message={`We could not find any movies or shows for “${q}”. Try a different spelling or a broader title.`}
            />
          </div>
        ) : (
          <div className="mt-8">
            <p className="text-xs text-zinc-500">
              Showing {visible.length} of {query.data?.pages[0]?.total_results ?? visible.length} results
            </p>
            <div className="mt-4 grid grid-cols-3 gap-x-3 gap-y-8 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7">
              {visible.map((item) => (
                <Card
                  key={`${item.media_type ?? typeFilter}-${item.id}`}
                  data={toCardData(item, typeFilter === 'all' ? undefined : typeFilter)}
                  fluid
                />
              ))}
            </div>
            <div ref={sentinelRef} className="flex justify-center py-10">
              {query.isFetchingNextPage ? <Spinner /> : null}
              {!query.hasNextPage ? <p className="text-xs text-zinc-600">End of results.</p> : null}
            </div>
          </div>
        )}
      </div>
    </>
  );
}
