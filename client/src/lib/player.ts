import { ACCENT_HEX, PLAYER_BASE } from './config';

export type PlayerTarget =
  | { type: 'movie'; id: number }
  | { type: 'tv'; id: number; season: number; episode: number };

export type PlayerOptions = {
  color?: string;
  progress?: number;
  autoplay?: boolean;
  nextEpisode?: boolean;
  episodeSelector?: boolean;
  autoplayNextEpisode?: boolean;
};

const AUTOPLAY_NEXT_KEY = 'watchy:autoplayNext';

export function getAutoplayNextPreference(): boolean {
  try {
    return localStorage.getItem(AUTOPLAY_NEXT_KEY) !== 'false';
  } catch {
    return true;
  }
}

export function setAutoplayNextPreference(value: boolean): void {
  try {
    localStorage.setItem(AUTOPLAY_NEXT_KEY, value ? 'true' : 'false');
  } catch {
    /* storage can be unavailable in private mode */
  }
}

/**
 * Build a third-party player URL. Only flags that are explicitly set are
 * appended; the accent colour is always sent without a leading '#'.
 */
export function buildPlayerUrl(target: PlayerTarget, options: PlayerOptions = {}): string {
  const base = PLAYER_BASE.replace(/\/+$/, '');
  const path =
    target.type === 'movie'
      ? `/movie/${target.id}`
      : `/tv/${target.id}/${target.season}/${target.episode}`;

  const params = new URLSearchParams();

  const rawColor = (options.color ?? ACCENT_HEX).replace('#', '');
  const color = rawColor.replace(/[^0-9a-fA-F]/g, '');
  params.set('color', color || ACCENT_HEX);

  if (typeof options.progress === 'number' && Number.isFinite(options.progress)) {
    params.set('progress', String(options.progress));
  }

  const flags: Array<keyof Pick<PlayerOptions, 'autoplay' | 'nextEpisode' | 'episodeSelector' | 'autoplayNextEpisode'>> = [
    'autoplay',
    'nextEpisode',
    'episodeSelector',
    'autoplayNextEpisode',
  ];
  for (const flag of flags) {
    if (options[flag] === true) params.set(flag, 'true');
  }

  const query = params.toString();
  return query ? `${base}${path}?${query}` : `${base}${path}`;
}

/** Sensible opt-in defaults for each media type. */
export function defaultPlayerOptions(target: PlayerTarget): PlayerOptions {
  return target.type === 'movie'
    ? { autoplay: true }
    : {
        nextEpisode: true,
        episodeSelector: true,
        autoplayNextEpisode: getAutoplayNextPreference(),
      };
}
