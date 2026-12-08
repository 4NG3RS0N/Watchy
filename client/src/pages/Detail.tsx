import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Seo } from '../components/Seo';
import { Row } from '../components/Row';
import { Card } from '../components/Card';
import { PlayerView } from '../components/PlayerView';
import { TrailerModal } from '../components/TrailerModal';
import { DetailSkeleton, Skeleton } from '../components/Skeleton';
import { ErrorState, Spinner } from '../components/States';
import {
  CheckIcon,
  EyeIcon,
  FilmIcon,
  PlayIcon,
  PlusIcon,
  StarIcon,
  UserIcon,
} from '../components/icons';
import { useAuth } from '../context/AuthProvider';
import { useLibrary } from '../context/LibraryProvider';
import { api } from '../lib/api';
import { watchPlayerProgress } from '../lib/playerEvents';
import {
  img,
  playPath,
  ratingOf,
  titleOf,
  tmdbApi,
  toCardData,
  trailerOf,
  yearOf,
} from '../lib/tmdb';
import type { Episode, MediaType } from '../lib/tmdb';
import { cn, formatAirDate, formatLongDate, formatRuntime, slugify } from '../lib/utils';

function useEpisodeWatched(type: MediaType, id: number) {
  const storageKey = `watchy:episodes:${type}:${id}`;

  const load = (): Set<string> => {
    try {
      const raw = localStorage.getItem(storageKey);
      const parsed: unknown = raw ? JSON.parse(raw) : [];
      if (!Array.isArray(parsed)) return new Set();
      return new Set(parsed.filter((value): value is string => typeof value === 'string'));
    } catch {
      return new Set();
    }
  };

  const [watched, setWatched] = useState<Set<string>>(load);

  useEffect(() => {
    setWatched(load());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storageKey]);

  const toggle = useCallback(
    (season: number, episode: number) => {
      setWatched((previous) => {
        const next = new Set(previous);
        const key = `${season}:${episode}`;
        if (next.has(key)) next.delete(key);
        else next.add(key);
        try {
          localStorage.setItem(storageKey, JSON.stringify([...next]));
        } catch {
          /* storage can be unavailable */
        }
        return next;
      });
    },
    [storageKey]
  );

  return { watched, toggle };
}

export function DetailPage({ type }: { type: MediaType }) {
  const { tmdbId } = useParams();
  const id = Number(tmdbId);
  const isValidId = Number.isFinite(id) && id > 0;
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { get, toggleWatchlist, toggleWatched, save, pendingKey } = useLibrary();

  const [trailerOpen, setTrailerOpen] = useState(false);
  const [partyError, setPartyError] = useState<string | null>(null);
  const [startingParty, setStartingParty] = useState(false);
  const [season, setSeason] = useState(() => Number(searchParams.get('s')) || 1);
  const [episode, setEpisode] = useState(() => Number(searchParams.get('e')) || 1);
  const play = searchParams.get('play') === 'true';
  const positionRef = useRef<{ seconds: number; duration: number } | null>(null);
  const { watched, toggle: toggleEpisodeWatched } = useEpisodeWatched(type, id);

  const detailQuery = useQuery({
    queryKey: ['detail', type, id],
    queryFn: () => tmdbApi.detail(type, id),
    enabled: isValidId,
    staleTime: 5 * 60 * 1000,
  });
  const detail = detailQuery.data;

  const seasonQuery = useQuery({
    queryKey: ['season', type, id, season],
    queryFn: () => tmdbApi.season(id, season),
    enabled: type === 'tv' && isValidId && season > 0,
    staleTime: 5 * 60 * 1000,
  });

  const collectionQuery = useQuery({
    queryKey: ['collection', detail?.belongs_to_collection?.id],
    queryFn: () => tmdbApi.collection(detail!.belongs_to_collection!.id),
    enabled: Boolean(detail?.belongs_to_collection?.id),
    staleTime: Infinity,
  });

  useEffect(() => {
    const nextSeason = Number(searchParams.get('s'));
    const nextEpisode = Number(searchParams.get('e'));
    if (Number.isFinite(nextSeason) && nextSeason > 0) setSeason(nextSeason);
    if (Number.isFinite(nextEpisode) && nextEpisode > 0) setEpisode(nextEpisode);
  }, [searchParams]);

  const card = useMemo(() => (detail ? toCardData(detail, type) : null), [detail, type]);
  const libraryItem = get(id, type);
  const inWatchlist = libraryItem?.status === 'watchlist';
  const isWatched = libraryItem?.status === 'watched';
  const pending = pendingKey === `${type}:${id}`;

  useEffect(() => {
    const intent = searchParams.get('intent');
    if (!user || !detail || !card) return;
    if (intent !== 'watchlist' && intent !== 'watched') return;
    void save({
      tmdbId: card.id,
      mediaType: card.mediaType,
      title: card.title,
      posterPath: card.posterPath,
      rating: card.rating,
      year: card.year,
      status: intent,
    });
    const next = new URLSearchParams(searchParams);
    next.delete('intent');
    setSearchParams(next, { replace: true });
  }, [user, detail, card, searchParams, setSearchParams, save]);

  // Third-party player events (vidy.st posts timeupdate messages to the parent).
  useEffect(() => {
    if (!play || !user) return undefined;
    positionRef.current = null;
    return watchPlayerProgress((position) => {
      positionRef.current = position;
    });
  }, [play, user, season, episode]);

  useEffect(() => {
    if (!play || !user || !detail || !card) return undefined;

    const seasonsBefore = (detail.seasons ?? [])
      .filter((entry) => entry.season_number > 0 && entry.season_number < season)
      .reduce((total, entry) => total + entry.episode_count, 0);
    const totalEpisodes = detail.number_of_episodes ?? 0;
    const episodeProgress =
      type === 'tv' && totalEpisodes > 0 ? Math.min((seasonsBefore + episode) / totalEpisodes, 0.99) : undefined;

    let cancelled = false;
    const record = () => {
      if (cancelled) return;
      const position = positionRef.current;
      const payload = {
        tmdbId: id,
        mediaType: type,
        title: card.title,
        posterPath: card.posterPath,
        rating: card.rating,
        year: card.year,
        ...(type === 'tv' ? { season, episode } : {}),
        ...(position
          ? {
              progress: Math.min(Math.max(position.seconds / position.duration, 0), 1),
              positionSeconds: Math.floor(position.seconds),
            }
          : episodeProgress !== undefined
            ? { progress: episodeProgress }
            : {}),
      };
      void api
        .saveProgress(payload)
        .then(() => queryClient.invalidateQueries({ queryKey: ['library'] }))
        .catch(() => {
          /* progress is best-effort */
        });
    };

    record();
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') record();
    }, 30000);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [play, user, detail, card, type, id, season, episode, queryClient]);

  if (!isValidId) {
    return (
      <div className="container-px pt-28">
        <ErrorState title="Title not found" message="That link is not a valid Watchy title." />
      </div>
    );
  }

  if (detailQuery.isLoading) {
    return (
      <>
        <Seo title="Loading title" path={`/${type}/${id}`} noindex />
        <DetailSkeleton />
      </>
    );
  }

  if (detailQuery.isError || !detail) {
    return (
      <div className="container-px pt-28">
        <Seo title="Title unavailable" path={`/${type}/${id}`} noindex />
        <ErrorState
          title="We could not load this title"
          message={(detailQuery.error as Error | null)?.message ?? 'Try again in a moment.'}
          onRetry={() => void detailQuery.refetch()}
        />
        <div className="mt-6 text-center">
          <Link to={`/browse/${type}`} className="text-sm font-semibold text-zinc-300 hover:text-white">
            Browse {type === 'movie' ? 'movies' : 'shows'}
          </Link>
        </div>
      </div>
    );
  }

  const name = titleOf(detail);
  const year = yearOf(detail);
  const rating = ratingOf(detail);
  const trailer = trailerOf(detail);
  const cast = detail.credits?.cast ?? [];
  const genres = detail.genres ?? [];
  const resumeSeason = libraryItem && (libraryItem.season > 1 || libraryItem.episode > 1) ? libraryItem.season : season;
  const resumeEpisode = libraryItem && (libraryItem.season > 1 || libraryItem.episode > 1) ? libraryItem.episode : episode;
  const startAt =
    type === 'movie'
      ? (libraryItem?.positionSeconds ?? 0)
      : libraryItem?.season === season && libraryItem?.episode === episode
        ? libraryItem.positionSeconds
        : 0;
  const playerPath =
    type === 'tv' ? playPath(type, id, resumeSeason, resumeEpisode) : playPath(type, id);
  const playLabel =
    type === 'tv'
      ? libraryItem && (resumeSeason > 1 || resumeEpisode > 1)
        ? `Continue S${resumeSeason} E${resumeEpisode}`
        : `Play S${season} E${episode}`
      : 'Play';

  const requireLogin = (intent: 'watchlist' | 'watched') => {
    if (user) return true;
    const next = new URLSearchParams(searchParams);
    next.set('intent', intent);
    navigate(`/login?returnTo=${encodeURIComponent(`${location.pathname}?${next.toString()}`)}`);
    return false;
  };

  const handlePlay = () => {
    navigate(playerPath);
  };

  const handleWatchlist = () => {
    if (!card || !requireLogin('watchlist')) return;
    void toggleWatchlist(card);
  };

  const handleWatched = () => {
    if (!card || !requireLogin('watched')) return;
    void toggleWatched(card);
  };

  const handleWatchParty = async () => {
    if (!user) {
      const full = `${location.pathname}${location.search}`;
      navigate(`/login?returnTo=${encodeURIComponent(full)}`);
      return;
    }
    if (!card) return;

    setPartyError(null);
    setStartingParty(true);
    try {
      const { party } = await api.createParty({
        tmdbId: card.id,
        mediaType: card.mediaType,
        title: card.title,
        posterPath: card.posterPath,
        rating: card.rating,
        year: card.year,
        ...(type === 'tv' ? { season, episode } : {}),
      });
      navigate(`/party/${party.code}`);
    } catch (error) {
      setPartyError(error instanceof Error ? error.message : 'Could not start a watch party.');
    } finally {
      setStartingParty(false);
    }
  };

  const changeSeason = (value: number) => {
    setSeason(value);
    setEpisode(1);
    if (play) navigate(playPath('tv', id, value, 1), { replace: true });
  };

  const selectEpisode = (nextSeason: number, nextEpisode: number) => {
    setSeason(nextSeason);
    setEpisode(nextEpisode);
    navigate(playPath('tv', id, nextSeason, nextEpisode), { replace: true });
  };

  const playEpisode = (target: Episode) => {
    navigate(playPath('tv', id, target.season_number, target.episode_number));
  };

  const similar = detail.similar?.results ?? [];
  const recommendations = detail.recommendations?.results ?? [];

  return (
    <>
      <Seo
        title={`${name}${year ? ` (${year})` : ''}`}
        description={detail.overview?.slice(0, 180) || `Watch ${name} on Watchy.`}
        path={`/${type}/${id}`}
        image={detail.backdrop_path ? img(detail.backdrop_path, 'w1280') : detail.poster_path ? img(detail.poster_path, 'w500') : null}
        type={type === 'movie' ? 'video.movie' : 'video.tv_show'}
      />

      <div className="relative">
        <div className="absolute inset-x-0 top-0 h-[440px] overflow-hidden sm:h-[520px]">
          {detail.backdrop_path ? (
            <img
              src={img(detail.backdrop_path, 'w1280')}
              alt=""
              className="h-full w-full object-cover object-top opacity-80"
              fetchPriority="high"
            />
          ) : null}
          <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/75 to-ink/30" />
          <div className="absolute inset-0 bg-gradient-to-r from-ink/85 via-ink/20 to-transparent" />
        </div>

        <div className="container-px relative pt-24 sm:pt-32">
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-zinc-400">
            <Link to="/" className="hover:text-white">
              Home
            </Link>
            <span aria-hidden="true">/</span>
            <Link to={`/browse/${type}`} className="hover:text-white">
              {type === 'movie' ? 'Movies' : 'Shows'}
            </Link>
          </nav>

          <div className="mt-5 flex flex-col gap-6 sm:flex-row sm:items-end">
            <div className="w-32 shrink-0 overflow-hidden rounded-xl border border-white/10 shadow-card sm:w-44 lg:w-52">
              {detail.poster_path ? (
                <img
                  src={img(detail.poster_path, 'w500')}
                  alt={`${name} poster`}
                  className="aspect-[2/3] w-full object-cover"
                />
              ) : (
                <div className="flex aspect-[2/3] w-full items-end bg-surface2 p-3 text-sm font-semibold text-zinc-400">
                  {name}
                </div>
              )}
            </div>

            <div className="min-w-0 flex-1 pb-1">
              <h1 className="text-3xl font-black leading-[1.02] tracking-tight text-white sm:text-4xl lg:text-5xl">
                {name}
                {year ? <span className="ml-2 align-middle text-xl font-semibold text-zinc-500">{year}</span> : null}
              </h1>
              {detail.tagline ? <p className="mt-2 max-w-2xl text-sm italic text-zinc-400">“{detail.tagline}”</p> : null}

              <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-zinc-300">
                {rating ? (
                  <span className="inline-flex items-center gap-1.5 font-semibold text-white">
                    <StarIcon className="h-4 w-4 text-accent" />
                    {rating.toFixed(1)}
                    {detail.vote_count ? (
                      <span className="text-xs font-normal text-zinc-500">({detail.vote_count.toLocaleString()})</span>
                    ) : null}
                  </span>
                ) : null}
                <span className="rounded-md border border-white/15 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide">
                  {type === 'movie' ? 'Movie' : 'Show'}
                </span>
                <span>{formatRuntime(detail.runtime)}</span>
                {type === 'tv' && detail.number_of_seasons ? (
                  <span>
                    {detail.number_of_seasons} season{detail.number_of_seasons > 1 ? 's' : ''}
                  </span>
                ) : null}
                <span>{formatLongDate(detail.release_date || detail.first_air_date)}</span>
                {detail.status ? <span className="text-zinc-500">{detail.status}</span> : null}
              </div>

              {genres.length ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  {genres.map((genre) => (
                    <Link key={genre.id} to={`/browse/${type}?genres=${slugify(genre.name)}`} className="chip">
                      {genre.name}
                    </Link>
                  ))}
                </div>
              ) : null}
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-2.5 pb-4">
            <button type="button" onClick={handlePlay} className="btn-primary px-6 py-3">
              <PlayIcon className="h-4 w-4" />
              {playLabel}
            </button>
            {trailer ? (
              <button type="button" className="btn-secondary py-3" onClick={() => setTrailerOpen(true)}>
                <FilmIcon className="h-4 w-4" />
                Trailer
              </button>
            ) : null}
            <button
              type="button"
              onClick={handleWatchlist}
              disabled={pending}
              aria-pressed={inWatchlist}
              className={cn('btn-secondary py-3', inWatchlist && 'border-accent/60 text-accent-soft')}
            >
              {pending ? <Spinner className="h-4 w-4" /> : inWatchlist ? <CheckIcon className="h-4 w-4" /> : <PlusIcon className="h-4 w-4" />}
              {inWatchlist ? 'In watchlist' : 'Watchlist'}
            </button>
            <button
              type="button"
              onClick={handleWatched}
              disabled={pending}
              aria-pressed={isWatched}
              className={cn('btn-secondary py-3', isWatched && 'border-accent/60 text-accent-soft')}
            >
              <EyeIcon className="h-4 w-4" />
              {isWatched ? 'Watched' : 'Mark as watched'}
            </button>
            <button
              type="button"
              onClick={() => void handleWatchParty()}
              disabled={startingParty}
              className="btn-secondary py-3"
              title={user ? `Start a watch party for ${name}` : 'Sign in to start a watch party'}
            >
              {startingParty ? <Spinner className="h-4 w-4" /> : <UserIcon className="h-4 w-4" />}
              Watch party
            </button>
          </div>

          {partyError ? (
            <p role="alert" className="mt-2 text-sm text-accent-soft">
              {partyError}
            </p>
          ) : null}
        </div>
      </div>

      <div className="container-px mt-6">
        {play ? (
          <div className="mb-10">
            <PlayerView
              target={
                type === 'movie'
                  ? { type: 'movie', id }
                  : { type: 'tv', id, season, episode }
              }
              title={name}
              seasons={detail.seasons}
              episodes={seasonQuery.data?.episodes}
              episodesLoading={seasonQuery.isLoading}
              startAt={startAt}
              onSelectEpisode={selectEpisode}
              onClose={() => {
                const next = new URLSearchParams(searchParams);
                next.delete('play');
                next.delete('s');
                next.delete('e');
                setSearchParams(next, { replace: true });
              }}
            />
          </div>
        ) : null}

        <div className="max-w-4xl">
          <h2 className="text-[11px] font-semibold uppercase tracking-[0.18em] text-zinc-500">Overview</h2>
          <p className="mt-3 text-sm leading-relaxed text-zinc-300 sm:text-base">
            {detail.overview || 'No synopsis has been added for this title yet.'}
          </p>
          <dl className="mt-6 grid grid-cols-2 gap-4 rounded-2xl border border-white/10 bg-surface p-4 text-sm sm:grid-cols-4">
            <div>
              <dt className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">Original language</dt>
              <dd className="mt-1 font-medium text-zinc-200">{detail.original_language?.toUpperCase() ?? '—'}</dd>
            </div>
            <div>
              <dt className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                {type === 'movie' ? 'Release date' : 'First aired'}
              </dt>
              <dd className="mt-1 font-medium text-zinc-200">
                {formatLongDate(detail.release_date || detail.first_air_date) || '—'}
              </dd>
            </div>
            <div>
              <dt className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">
                {type === 'movie' ? 'Runtime' : 'Episodes'}
              </dt>
              <dd className="mt-1 font-medium text-zinc-200">
                {type === 'movie'
                  ? formatRuntime(detail.runtime) || '—'
                  : detail.number_of_episodes
                    ? `${detail.number_of_episodes} episodes`
                    : '—'}
              </dd>
            </div>
            <div>
              <dt className="text-[10px] font-semibold uppercase tracking-wider text-zinc-500">Status</dt>
              <dd className="mt-1 font-medium text-zinc-200">{detail.status || '—'}</dd>
            </div>
          </dl>
        </div>

        {type === 'tv' && detail.seasons?.length ? (
          <section className="mt-12" aria-labelledby="episodes-heading">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 id="episodes-heading" className="text-xl font-bold tracking-tight text-white">
                Episodes
              </h2>
              <label className="flex items-center gap-2 text-xs text-zinc-400">
                Season
                <select
                  value={season}
                  onChange={(event) => changeSeason(Number(event.target.value))}
                  className="rounded-lg border border-white/10 bg-surface2 px-3 py-2 text-sm font-medium text-zinc-200 focus:border-accent/60 focus:outline-none"
                >
                  {detail.seasons
                    .filter((entry) => entry.season_number >= 0)
                    .map((entry) => (
                      <option key={entry.id} value={entry.season_number}>
                        {entry.name}
                      </option>
                    ))}
                </select>
              </label>
            </div>

            <div className="mt-4 divide-y divide-white/10 overflow-hidden rounded-2xl border border-white/10 bg-surface">
              {seasonQuery.isLoading ? (
                <div className="space-y-3 p-4">
                  {Array.from({ length: 5 }).map((_, index) => (
                    <div key={index} className="flex gap-4">
                      <Skeleton className="aspect-video w-36 rounded-lg" />
                      <div className="flex-1 space-y-2 py-2">
                        <Skeleton className="h-3 w-1/2" />
                        <Skeleton className="h-3 w-3/4" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : seasonQuery.isError ? (
                <div className="p-4">
                  <ErrorState
                    title="Episodes unavailable"
                    message={(seasonQuery.error as Error).message}
                    onRetry={() => void seasonQuery.refetch()}
                  />
                </div>
              ) : (seasonQuery.data?.episodes ?? []).length === 0 ? (
                <p className="p-6 text-sm text-zinc-400">No episodes listed for this season.</p>
              ) : (
                (seasonQuery.data?.episodes ?? []).map((entry) => {
                  const episodeWatched = watched.has(`${entry.season_number}:${entry.episode_number}`);
                  return (
                    <div key={entry.id} className="flex gap-3 p-3 sm:gap-4 sm:p-4">
                      <button
                        type="button"
                        onClick={() => playEpisode(entry)}
                        aria-label={`Play ${entry.name}`}
                        className="group relative aspect-video w-32 shrink-0 overflow-hidden rounded-lg bg-black sm:w-44"
                      >
                        {entry.still_path ? (
                          <img
                            src={img(entry.still_path, 'w300')}
                            alt=""
                            loading="lazy"
                            className="h-full w-full object-cover opacity-80 transition group-hover:opacity-100"
                          />
                        ) : (
                          <span className="flex h-full w-full items-center justify-center text-[10px] text-zinc-600">
                            No still
                          </span>
                        )}
                        <span className="absolute inset-0 flex items-center justify-center">
                          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-black/75 text-white">
                            <PlayIcon className="h-4 w-4" />
                          </span>
                        </span>
                      </button>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-[11px] text-zinc-500">
                              E{entry.episode_number}
                              {entry.air_date ? ` · ${formatAirDate(entry.air_date)}` : ''}
                              {entry.runtime ? ` · ${formatRuntime(entry.runtime)}` : ''}
                            </p>
                            <h3 className="mt-0.5 truncate text-sm font-semibold text-white">{entry.name}</h3>
                          </div>
                          <button
                            type="button"
                            onClick={() => toggleEpisodeWatched(entry.season_number, entry.episode_number)}
                            aria-pressed={episodeWatched}
                            aria-label={`Mark ${entry.name} as ${episodeWatched ? 'unwatched' : 'watched'}`}
                            className={cn(
                              'flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition',
                              episodeWatched
                                ? 'border-accent bg-accent text-white'
                                : 'border-white/15 text-zinc-500 hover:border-white/40 hover:text-white'
                            )}
                          >
                            <CheckIcon className="h-4 w-4" />
                          </button>
                        </div>
                        {entry.overview ? (
                          <p className="line-clamp-2 mt-1.5 text-xs leading-relaxed text-zinc-400">{entry.overview}</p>
                        ) : null}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </section>
        ) : null}
      </div>

      {cast.length ? (
        <Row title="Top billed cast" className="mt-12">
          {cast.slice(0, 10).map((person) => (
            <div key={person.id} className="w-[96px] shrink-0 sm:w-[112px]">
              <div className="aspect-square overflow-hidden rounded-full border border-white/10 bg-surface2">
                {person.profile_path ? (
                  <img
                    src={img(person.profile_path, 'w185')}
                    alt={person.name}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span className="flex h-full w-full items-center justify-center text-xs text-zinc-600">
                    {person.name.slice(0, 1)}
                  </span>
                )}
              </div>
              <p className="mt-2 truncate text-xs font-semibold text-zinc-200">{person.name}</p>
              {person.character ? <p className="truncate text-[11px] text-zinc-500">{person.character}</p> : null}
            </div>
          ))}
        </Row>
      ) : null}

      {similar.length ? (
        <Row title="Similar" className="mt-12">
          {similar.slice(0, 20).map((item) => (
            <Card key={`similar-${item.id}`} data={toCardData(item, type)} />
          ))}
        </Row>
      ) : null}

      {recommendations.length ? (
        <Row title="Recommended" className="mt-12">
          {recommendations.slice(0, 20).map((item) => (
            <Card key={`rec-${item.id}`} data={toCardData(item, type)} />
          ))}
        </Row>
      ) : null}

      {collectionQuery.data?.parts?.length ? (
        <Row title={`Part of ${collectionQuery.data.name}`} className="mt-12">
          {collectionQuery.data.parts.map((item) => (
            <Card key={`collection-${item.id}`} data={toCardData(item, 'movie')} />
          ))}
        </Row>
      ) : null}

      {trailerOpen && trailer ? <TrailerModal video={trailer} onClose={() => setTrailerOpen(false)} /> : null}
    </>
  );
}
