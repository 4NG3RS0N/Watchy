import { useState } from 'react';
import type { PlayerTarget } from '../lib/player';
import {
  buildPlayerUrl,
  defaultPlayerOptions,
  getAutoplayNextPreference,
  setAutoplayNextPreference,
} from '../lib/player';
import type { Episode, Season } from '../lib/tmdb';
import { formatAirDate, formatRuntime } from '../lib/utils';
import { PlayerFrame } from './PlayerFrame';
import { ChevronLeftIcon, ChevronRightIcon, CloseIcon } from './icons';

interface PlayerViewProps {
  target: PlayerTarget;
  title: string;
  seasons?: Season[];
  episodes?: Episode[];
  episodesLoading?: boolean;
  /** Resume position in seconds (vidy.st `progress` flag). */
  startAt?: number;
  onSelectEpisode: (season: number, episode: number) => void;
  onClose: () => void;
}

export function PlayerView({
  target,
  title,
  seasons,
  episodes,
  episodesLoading,
  startAt,
  onSelectEpisode,
  onClose,
}: PlayerViewProps) {
  const [autoplayNext, setAutoplayNext] = useState<boolean>(() => getAutoplayNextPreference());

  const isTv = target.type === 'tv';
  const seasonNumber = target.type === 'tv' ? target.season : 1;
  const episodeNumber = target.type === 'tv' ? target.episode : 1;

  const url = buildPlayerUrl(target, {
    ...defaultPlayerOptions(target),
    ...(isTv ? { autoplayNextEpisode: autoplayNext } : {}),
    ...(typeof startAt === 'number' && startAt > 0 ? { progress: Math.floor(startAt) } : {}),
  });

  const currentSeason = seasons?.find((season) => season.season_number === seasonNumber);
  const episodeCount = episodes?.length ?? currentSeason?.episode_count ?? 0;

  const availableSeasons = (seasons ?? []).filter((season) => season.season_number > 0);
  const prevSeason = availableSeasons.find((season) => season.season_number === seasonNumber - 1);
  const nextSeason = availableSeasons.find((season) => season.season_number === seasonNumber + 1);

  const currentEpisode = episodes?.find((episode) => episode.episode_number === episodeNumber);

  const goPrev = () => {
    if (target.type !== 'tv') return;
    if (target.episode > 1) onSelectEpisode(target.season, target.episode - 1);
    else if (prevSeason) onSelectEpisode(prevSeason.season_number, Math.max(prevSeason.episode_count || 1, 1));
  };

  const goNext = () => {
    if (target.type !== 'tv') return;
    if (episodeCount > 0 && target.episode < episodeCount) onSelectEpisode(target.season, target.episode + 1);
    else if (nextSeason) onSelectEpisode(nextSeason.season_number, 1);
  };

  const toggleAutoplayNext = () => {
    const next = !autoplayNext;
    setAutoplayNext(next);
    setAutoplayNextPreference(next);
  };

  return (
    <section id="player" aria-label={`${title} player`} className="scroll-mt-24">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-accent">Now playing</p>
          <h2 className="mt-1 truncate text-base font-semibold text-white sm:text-lg">
            {title}
            {isTv ? ` · S${seasonNumber} E${episodeNumber}` : ''}
          </h2>
        </div>
        <div className="flex items-center gap-2">
          {isTv ? (
            <label className="flex cursor-pointer items-center gap-2 text-xs text-zinc-400">
              <input
                type="checkbox"
                checked={autoplayNext}
                onChange={toggleAutoplayNext}
                className="h-4 w-4 accent-[#DC2626]"
              />
              Autoplay next
            </label>
          ) : null}
          <button type="button" onClick={onClose} className="btn-ghost px-3 py-2 text-xs">
            <CloseIcon className="h-4 w-4" />
            Back to details
          </button>
        </div>
      </div>

      <PlayerFrame src={url} title={title} />

      {isTv ? (
        <div className="mt-5 rounded-xl border border-white/10 bg-surface p-4">
          <div className="flex flex-wrap items-end gap-3">
            <label className="flex min-w-[130px] flex-1 flex-col gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
              Season
              <select
                value={seasonNumber}
                onChange={(event) => onSelectEpisode(Number(event.target.value), 1)}
                className="field py-2.5"
              >
                {availableSeasons.map((season) => (
                  <option key={season.id} value={season.season_number}>
                    {season.name || `Season ${season.season_number}`}
                  </option>
                ))}
                {availableSeasons.length === 0 ? <option value={seasonNumber}>Season {seasonNumber}</option> : null}
              </select>
            </label>
            <label className="flex min-w-[130px] flex-1 flex-col gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
              Episode
              <select
                value={episodeNumber}
                onChange={(event) => onSelectEpisode(seasonNumber, Number(event.target.value))}
                className="field py-2.5"
              >
                {Array.from({ length: Math.max(episodeCount, episodeNumber) }).map((_, index) => (
                  <option key={index + 1} value={index + 1}>
                    Episode {index + 1}
                  </option>
                ))}
              </select>
            </label>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={goPrev}
                aria-label="Previous episode"
                className="btn-secondary h-11 w-11 px-0"
              >
                <ChevronLeftIcon className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={goNext}
                aria-label="Next episode"
                className="btn-secondary h-11 w-11 px-0"
              >
                <ChevronRightIcon className="h-4 w-4" />
              </button>
            </div>
          </div>

          {episodesLoading ? (
            <p className="mt-3 text-xs text-zinc-500">Loading episode details…</p>
          ) : currentEpisode ? (
            <p className="mt-3 text-xs text-zinc-500">
              <span className="font-medium text-zinc-300">{currentEpisode.name}</span>
              {currentEpisode.air_date ? ` · ${formatAirDate(currentEpisode.air_date)}` : ''}
              {currentEpisode.runtime ? ` · ${formatRuntime(currentEpisode.runtime)}` : ''}
            </p>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
