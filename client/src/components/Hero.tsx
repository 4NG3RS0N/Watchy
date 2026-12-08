import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { img, mediaTypeOf, playPath, ratingOf, titleOf, tmdbApi, trailerOf, yearOf } from '../lib/tmdb';
import { isRecent } from '../lib/utils';
import { HeroSkeleton } from './Skeleton';
import { TrailerModal } from './TrailerModal';
import { FilmIcon, PlayIcon, StarIcon } from './icons';
import type { MediaSummary } from '../lib/tmdb';

export function Hero({ items, loading }: { items: MediaSummary[]; loading: boolean }) {
  const reducedMotion = useReducedMotion();
  const navigate = useNavigate();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [trailerOpen, setTrailerOpen] = useState(false);

  const slides = useMemo(() => items.filter((item) => item.backdrop_path).slice(0, 7), [items]);
  const active = slides.length ? slides[index % slides.length] : undefined;
  const activeType = active ? mediaTypeOf(active) : 'movie';

  const genreQueries = useQuery({
    queryKey: ['genres', 'both'],
    queryFn: async () => {
      const [movies, tv] = await Promise.all([tmdbApi.genres('movie'), tmdbApi.genres('tv')]);
      return [...movies.genres, ...tv.genres];
    },
    staleTime: Infinity,
    enabled: Boolean(active),
  });

  const detailQuery = useQuery({
    queryKey: ['hero-detail', activeType, active?.id],
    queryFn: () => tmdbApi.detail(activeType, active!.id),
    enabled: Boolean(active),
    staleTime: 5 * 60 * 1000,
  });

  const detail = detailQuery.data;
  const trailer = trailerOf(detail);
  const genres = detail?.genres?.length
    ? detail.genres
    : (active?.genre_ids ?? [])
        .map((id) => genreQueries.data?.find((genre) => genre.id === id))
        .filter((genre): genre is { id: number; name: string } => Boolean(genre));

  useEffect(() => {
    if (paused || reducedMotion || slides.length < 2) return undefined;
    const timer = window.setInterval(() => {
      setIndex((current) => (current + 1) % slides.length);
    }, 8000);
    return () => window.clearInterval(timer);
  }, [paused, reducedMotion, slides.length]);

  useEffect(() => {
    setTrailerOpen(false);
    if (detailQuery.isError) setTrailerOpen(false);
  }, [index, detailQuery.isError]);

  if (loading) return <HeroSkeleton />;
  if (!active) return null;

  const title = titleOf(active);
  const rating = ratingOf(active);
  const year = yearOf(active);
  const typeLabel = activeType === 'tv' ? 'Show' : 'Movie';
  const typeLabelPlural = activeType === 'tv' ? 'Shows' : 'Movies';
  const rank = (index % slides.length) + 1;
  const playHref = playPath(activeType, active.id);

  const handlePlay = () => {
    navigate(playHref);
  };

  return (
    <section
      className="relative flex min-h-[640px] flex-col justify-end overflow-hidden md:min-h-[88vh]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
      aria-label="Featured titles"
    >
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.img
          key={active.id}
          src={img(active.backdrop_path, 'w1280')}
          alt=""
          initial={{ opacity: 0, scale: 1.02 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.7, ease: 'easeOut' }}
          className="absolute inset-0 h-full w-full object-cover object-top"
          fetchPriority="high"
        />
      </AnimatePresence>

      <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/70 to-ink/10" />
      <div className="absolute inset-0 bg-gradient-to-r from-ink via-ink/60 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-ink to-transparent" />

      <div className="container-px relative z-10 pb-14 pt-32 md:pb-20">
        <motion.div
          key={`content-${active.id}`}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: 'easeOut' }}
          className="max-w-2xl"
        >
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-accent/40 bg-accent/15 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-accent-soft">
              TOP 10 #{rank} in {typeLabelPlural}
            </span>
            {isRecent(active.release_date || active.first_air_date) ? (
              <span className="rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-wide text-white">
                Recently added
              </span>
            ) : null}
          </div>

          <h1 className="mt-4 text-4xl font-black leading-[0.98] tracking-[-0.04em] text-white sm:text-5xl lg:text-6xl">
            {title}
          </h1>

          <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-zinc-300">
            {rating ? (
              <span className="inline-flex items-center gap-1.5 font-semibold text-white">
                <StarIcon className="h-4 w-4 text-accent" />
                {rating.toFixed(1)}
              </span>
            ) : null}
            {year ? <span>{year}</span> : null}
            <span className="rounded-md border border-white/15 px-2 py-0.5 text-[11px] font-semibold text-zinc-200">
              {typeLabel}
            </span>
            {detail?.runtime ? <span>{Math.round(detail.runtime / 60)}h {detail.runtime % 60}m</span> : null}
            {detail?.number_of_seasons ? (
              <span>
                {detail.number_of_seasons} season{detail.number_of_seasons > 1 ? 's' : ''}
              </span>
            ) : null}
          </div>

          {genres.length ? (
            <div className="mt-3 flex flex-wrap gap-2">
              {genres.slice(0, 4).map((genre) => (
                <Link
                  key={genre.id}
                  to={`/browse/${activeType}?genres=${genre.name.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-')}`}
                  className="chip"
                >
                  {genre.name}
                </Link>
              ))}
            </div>
          ) : null}

          <p className="line-clamp-3 mt-4 max-w-xl text-sm leading-relaxed text-zinc-300 sm:text-base">
            {active.overview || detail?.overview || 'No synopsis available for this title yet.'}
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <button type="button" onClick={handlePlay} className="btn-primary px-6 py-3">
              <PlayIcon className="h-4 w-4" />
              Play
            </button>
            <Link
              to={`/${activeType}/${active.id}`}
              className="btn-secondary px-6 py-3"
            >
              More info
            </Link>
            {trailer ? (
              <button type="button" onClick={() => setTrailerOpen(true)} className="btn-ghost px-4 py-3">
                <FilmIcon className="h-4 w-4" />
                See trailer
              </button>
            ) : null}
          </div>

          <div className="mt-6 flex items-center gap-2" role="tablist" aria-label="Featured titles">
            {slides.map((slide, slideIndex) => (
              <button
                key={slide.id}
                type="button"
                role="tab"
                aria-selected={slideIndex === index % slides.length}
                aria-label={`Featured: ${titleOf(slide)}`}
                onClick={() => setIndex(slideIndex)}
                className={
                  slideIndex === index % slides.length
                    ? 'h-1.5 w-7 rounded-full bg-accent transition-all'
                    : 'h-1.5 w-1.5 rounded-full bg-white/25 transition-all hover:bg-white/50'
                }
              />
            ))}
          </div>
        </motion.div>
      </div>

      {trailerOpen && trailer ? <TrailerModal video={trailer} onClose={() => setTrailerOpen(false)} /> : null}
    </section>
  );
}
