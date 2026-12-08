import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { Seo } from '../components/Seo';
import { FilterBar } from '../components/FilterBar';
import type { BrowseFilters } from '../components/FilterBar';
import { Card } from '../components/Card';
import { CardGridSkeleton } from '../components/Skeleton';
import { EmptyState, ErrorState, Spinner } from '../components/States';
import { useInfiniteScroll } from '../hooks';
import { MOVIE_GENRE_LINKS, TV_GENRE_LINKS } from '../lib/config';
import { tmdbApi, toCardData } from '../lib/tmdb';
import type { MediaType } from '../lib/tmdb';
import { slugify } from '../lib/utils';

const COPY: Record<MediaType, { title: string; description: string; label: string }> = {
  movie: {
    title: 'Movies',
    description: 'Browse movies by genre, year, rating and language.',
    label: 'Every kind of movie night',
  },
  tv: {
    title: 'TV Shows',
    description: 'Browse TV shows by genre, year, rating and language.',
    label: 'One more episode',
  },
};

export function BrowsePage({ type }: { type: MediaType }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const copy = COPY[type];

  const genre = searchParams.get('genres')?.split(',')[0]?.trim() || 'any';
  const year = searchParams.get('year') || 'any';
  const sort = searchParams.get('sort') || 'popularity.desc';
  const language = searchParams.get('language') || 'any';

  const genresQuery = useQuery({
    queryKey: ['genres', type],
    queryFn: () => tmdbApi.genres(type),
    staleTime: Infinity,
  });

  const genreLinks = useMemo(() => {
    const fallback = type === 'movie' ? MOVIE_GENRE_LINKS : TV_GENRE_LINKS;
    const raw = genresQuery.data?.genres?.length ? genresQuery.data.genres : fallback;
    return raw.map((entry) => ({ id: entry.id, name: entry.name, slug: slugify(entry.name) }));
  }, [genresQuery.data, type]);

  const is4k = genre === '4k';
  const selectedGenreId = genreLinks.find((entry) => entry.slug === genre)?.id;

  const dateField = type === 'movie' ? 'primary_release_date' : 'first_air_date';

  const buildDiscoverParams = (): Record<string, string> => {
    const params: Record<string, string> = {
      sort_by: sort === 'newest' ? `${dateField}.desc` : sort,
      include_adult: 'false',
    };
    if (selectedGenreId) params.with_genres = String(selectedGenreId);
    if (language !== 'any') params.with_original_language = language;
    if (sort === 'vote_average.desc') params['vote_count.gte'] = '200';

    if (year !== 'any') {
      let from = '';
      let to = '';
      if (/^\d{4}$/.test(year)) {
        from = `${year}-01-01`;
        to = `${year}-12-31`;
      } else if (/^\d{4}s$/.test(year)) {
        const start = Number(year.slice(0, 4));
        from = `${start}-01-01`;
        to = `${start + 9}-12-31`;
      } else if (year === 'classic') {
        to = '1989-12-31';
      }
      if (from) params[`${dateField}.gte`] = from;
      if (to) params[`${dateField}.lte`] = to;
    }

    if (is4k) {
      params.sort_by = `${dateField}.desc`;
      params['vote_average.gte'] = '7';
      params['vote_count.gte'] = '100';
    }

    return params;
  };

  const query = useInfiniteQuery({
    queryKey: ['browse', type, genre, year, sort, language],
    queryFn: ({ pageParam }) => tmdbApi.discover(type, buildDiscoverParams(), pageParam),
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.page < Math.min(lastPage.total_pages || 1, 500) ? lastPage.page + 1 : undefined,
  });

  const items = query.data?.pages.flatMap((page) => page.results) ?? [];
  const firstPageTotal = query.data?.pages[0]?.total_results ?? 0;

  const sentinelRef = useInfiniteScroll(() => {
    if (query.hasNextPage && !query.isFetchingNextPage) void query.fetchNextPage();
  }, Boolean(query.hasNextPage));

  const values: BrowseFilters = { genre, year, sort, language };

  const updateFilters = (patch: Partial<BrowseFilters>) => {
    const next = new URLSearchParams(searchParams);
    const paramNames: Record<keyof BrowseFilters, string> = {
      genre: 'genres',
      year: 'year',
      sort: 'sort',
      language: 'language',
    };
    for (const [key, value] of Object.entries(patch) as Array<[keyof BrowseFilters, string]>) {
      const isDefault = value === 'any' || (key === 'sort' && value === 'popularity.desc');
      if (!value || isDefault) next.delete(paramNames[key]);
      else next.set(paramNames[key], value);
    }
    setSearchParams(next, { replace: true });
  };

  return (
    <>
      <Seo title={`${copy.title} - Browse`} description={copy.description} path={`/browse/${type}`} />

      <div className="container-px pt-24 sm:pt-28">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-accent">{copy.label}</p>
            <h1 className="mt-2 text-3xl font-black tracking-tight text-white sm:text-4xl">{copy.title}</h1>
            <p className="mt-2 text-sm text-zinc-400">{copy.description}</p>
          </div>
          <div className="flex rounded-full border border-white/10 bg-surface p-1">
            <Link
              to="/browse/movie"
              className={
                type === 'movie'
                  ? 'rounded-full bg-white px-4 py-1.5 text-xs font-bold text-ink'
                  : 'rounded-full px-4 py-1.5 text-xs font-semibold text-zinc-400 hover:text-white'
              }
            >
              Movies
            </Link>
            <Link
              to="/browse/tv"
              className={
                type === 'tv'
                  ? 'rounded-full bg-white px-4 py-1.5 text-xs font-bold text-ink'
                  : 'rounded-full px-4 py-1.5 text-xs font-semibold text-zinc-400 hover:text-white'
              }
            >
              Shows
            </Link>
          </div>
        </div>

        <div className="mt-6">
          <FilterBar
            genres={genreLinks}
            values={values}
            onChange={updateFilters}
            onClear={() => setSearchParams({}, { replace: true })}
            count={query.data ? firstPageTotal : undefined}
          />
        </div>

        <div className="mt-8">
          {query.isLoading ? (
            <CardGridSkeleton count={21} />
          ) : query.isError && items.length === 0 ? (
            <ErrorState
              title={`Could not load ${copy.title.toLowerCase()}`}
              message={(query.error as Error).message}
              onRetry={() => void query.refetch()}
            />
          ) : items.length === 0 ? (
            <EmptyState
              title="No titles match those filters"
              message="Try widening the year range, choosing another genre or clearing the filters."
            >
              <button type="button" className="btn-secondary" onClick={() => setSearchParams({})}>
                Clear all filters
              </button>
            </EmptyState>
          ) : (
            <>
              <div className="grid grid-cols-3 gap-x-3 gap-y-8 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-7">
                {items.map((item) => (
                  <Card key={`${type}-${item.id}`} data={toCardData(item, type)} fluid />
                ))}
              </div>
              <div ref={sentinelRef} className="flex justify-center py-10">
                {query.isFetchingNextPage ? <Spinner /> : null}
                {!query.hasNextPage && items.length > 0 ? (
                  <p className="text-xs text-zinc-600">You have reached the end.</p>
                ) : null}
              </div>
            </>
          )}
        </div>
      </div>
    </>
  );
}
