import { Link } from 'react-router-dom';
import { useQueries, useQuery } from '@tanstack/react-query';
import { Hero } from '../components/Hero';
import { Row } from '../components/Row';
import { Card } from '../components/Card';
import { Seo } from '../components/Seo';
import { ErrorState } from '../components/States';
import { useAuth } from '../context/AuthProvider';
import { useLibrary } from '../context/LibraryProvider';
import {
  MOVIE_GENRE_LINKS,
  PROVIDER_ROWS,
  TV_GENRE_LINKS,
  WATCH_REGION,
} from '../lib/config';
import {
  episodeLabel,
  libraryToCard,
  playPath,
  tmdbApi,
  toCardData,
} from '../lib/tmdb';
import type { MediaDetail, MediaSummary } from '../lib/tmdb';
import { formatAirDate, isRecent } from '../lib/utils';

function GenreCloud() {
  return (
    <section className="container-px mt-12 md:mt-16" aria-labelledby="popular-genres">
      <h2 id="popular-genres" className="text-lg font-bold tracking-tight text-white sm:text-xl">
        Popular Genres
      </h2>
      <div className="mt-4 grid gap-6 rounded-2xl border border-white/10 bg-surface p-5 md:grid-cols-2">
        <div>
          <h3 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-zinc-500">Movies</h3>
          <div className="mt-3 flex flex-wrap gap-2">
            {MOVIE_GENRE_LINKS.map((genre) => (
              <Link key={genre.id} to={`/browse/movie?genres=${genre.slug}`} className="chip">
                {genre.name}
              </Link>
            ))}
          </div>
        </div>
        <div>
          <h3 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-zinc-500">TV Shows</h3>
          <div className="mt-3 flex flex-wrap gap-2">
            {TV_GENRE_LINKS.map((genre) => (
              <Link key={genre.id} to={`/browse/tv?genres=${genre.slug}`} className="chip">
                {genre.name}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

export function HomePage() {
  const { user } = useAuth();
  const { items, isLoading: libraryLoading } = useLibrary();

  const trendingWeek = useQuery({
    queryKey: ['trending', 'week'],
    queryFn: () => tmdbApi.trending('week'),
    staleTime: 5 * 60 * 1000,
  });

  const trendingDay = useQuery({
    queryKey: ['trending', 'day'],
    queryFn: () => tmdbApi.trending('day'),
    staleTime: 5 * 60 * 1000,
  });

  const onTheAir = useQuery({
    queryKey: ['tv', 'on_the_air'],
    queryFn: () => tmdbApi.onTheAir(),
    staleTime: 5 * 60 * 1000,
  });

  const topMovies = useQuery({
    queryKey: ['top_rated', 'movie'],
    queryFn: () => tmdbApi.topRated('movie'),
    staleTime: 10 * 60 * 1000,
  });

  const topShows = useQuery({
    queryKey: ['top_rated', 'tv'],
    queryFn: () => tmdbApi.topRated('tv'),
    staleTime: 10 * 60 * 1000,
  });

  const fourK = useQuery({
    queryKey: ['discover', 'movie', '4k-home'],
    queryFn: () =>
      tmdbApi.discover('movie', {
        sort_by: 'primary_release_date.desc',
        'vote_average.gte': '7',
        'vote_count.gte': '100',
      }),
    staleTime: 10 * 60 * 1000,
  });

  const providerQueries = useQueries({
    queries: PROVIDER_ROWS.map((row) => ({
      queryKey: ['provider-row', row.id],
      queryFn: () =>
        tmdbApi.discover(row.mediaType, {
          with_watch_providers: String(row.id),
          watch_region: WATCH_REGION,
          sort_by: 'popularity.desc',
        }),
      staleTime: 10 * 60 * 1000,
    })),
  });

  const onAirShows = (onTheAir.data?.results ?? []).slice(0, 10);
  const airDetails = useQueries({
    queries: onAirShows.map((show) => ({
      queryKey: ['tv', show.id],
      queryFn: () => tmdbApi.detail<MediaDetail>('tv', show.id),
      staleTime: 10 * 60 * 1000,
    })),
  });

  const continueWatching = user ? items.filter((item) => item.status === 'watching').slice(0, 12) : [];
  const watchlist = user ? items.filter((item) => item.status === 'watchlist').slice(0, 12) : [];

  const heroError = trendingWeek.error as Error | null;

  if (trendingWeek.isError) {
    return (
      <>
        <Seo
          title="Watchy - Watch Movies & TV Shows"
          description="Watchy could not load discovery right now."
          noindex
        />
        <div className="container-px pt-28 sm:pt-32">
          <div className="mx-auto max-w-2xl">
            <ErrorState
              title="Discovery is unavailable"
              message={heroError?.message ?? 'Watchy could not reach its metadata service.'}
              onRetry={() => void trendingWeek.refetch()}
            />
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <Seo title="Watchy - Watch Movies & TV Shows" path="/" />

      <Hero items={trendingWeek.data?.results ?? []} loading={trendingWeek.isLoading} />

      {user && !libraryLoading && continueWatching.length > 0 ? (
        <Row title="Continue watching" href="/library?tab=continue" subtitle="Pick up where you left off">
          {continueWatching.map((item) => (
            <Card
              key={item.id}
              data={libraryToCard(item)}
              hrefOverride={playPath(item.mediaType, item.tmdbId, item.season, item.episode)}
              episodeInfo={item.mediaType === 'tv' ? episodeLabel(item.season, item.episode) : undefined}
              progress={item.progress}
            />
          ))}
        </Row>
      ) : null}

      {user && !libraryLoading && watchlist.length > 0 ? (
        <Row title="Watchlist" href="/library?tab=watchlist" subtitle="Saved for later">
          {watchlist.map((item) => (
            <Card key={item.id} data={libraryToCard(item)} />
          ))}
        </Row>
      ) : null}

      <Row title="TOP 10 on Watchy" subtitle="Today's most-watched titles" loading={trendingDay.isLoading}>
        {(trendingDay.data?.results ?? [])
          .filter((item) => item.media_type === 'movie' || item.media_type === 'tv')
          .slice(0, 10)
          .map((item, index) => (
            <Card key={`${item.media_type}-${item.id}`} data={toCardData(item)} rank={index + 1} />
          ))}
      </Row>

      <Row
        title="Current & upcoming TV shows"
        href="/browse/tv"
        subtitle="Next episodes, straight from the schedule"
        loading={onTheAir.isLoading}
      >
        {onAirShows.map((show, index) => {
          const detail = airDetails[index]?.data;
          const episode = detail?.next_episode_to_air || detail?.last_episode_to_air;
          const info = episode
            ? `S${episode.season_number}.E${episode.episode_number} · ${formatAirDate(episode.air_date)}`
            : undefined;
          return <Card key={show.id} data={toCardData(show, 'tv')} episodeInfo={info} />;
        })}
      </Row>

      <Row title="Trending This Week" subtitle="What everyone is talking about" loading={trendingWeek.isLoading}>
        {(trendingWeek.data?.results ?? [])
          .filter((item): item is MediaSummary & { media_type: 'movie' | 'tv' } =>
            item.media_type === 'movie' || item.media_type === 'tv'
          )
          .slice(0, 20)
          .map((item) => (
            <Card
              key={`week-${item.media_type}-${item.id}`}
              data={toCardData(item)}
              recentlyAdded={isRecent(item.release_date || item.first_air_date)}
            />
          ))}
      </Row>

      {PROVIDER_ROWS.map((row, index) => {
        const providerQuery = providerQueries[index];
        return (
          <Row key={row.id} title={row.title} loading={providerQuery?.isLoading}>
            {(providerQuery?.data?.results ?? []).slice(0, 20).map((item) => (
              <Card key={`${row.id}-${item.id}`} data={toCardData(item, row.mediaType)} />
            ))}
          </Row>
        );
      })}

      <Row
        title="Recently added in 4K"
        href="/browse/movie?genres=4k"
        subtitle="Newest high-rated releases"
        loading={fourK.isLoading}
      >
        {(fourK.data?.results ?? []).slice(0, 20).map((item) => (
          <Card key={`4k-${item.id}`} data={toCardData(item, 'movie')} />
        ))}
      </Row>

      <Row title="Top rated movies" href="/browse/movie?sort=vote_average.desc" loading={topMovies.isLoading}>
        {(topMovies.data?.results ?? []).slice(0, 20).map((item) => (
          <Card key={`top-movie-${item.id}`} data={toCardData(item, 'movie')} />
        ))}
      </Row>

      <Row title="Top rated shows" href="/browse/tv?sort=vote_average.desc" loading={topShows.isLoading}>
        {(topShows.data?.results ?? []).slice(0, 20).map((item) => (
          <Card key={`top-tv-${item.id}`} data={toCardData(item, 'tv')} />
        ))}
      </Row>

      <GenreCloud />
    </>
  );
}
