import { tmdbGet } from './api';

export type MediaType = 'movie' | 'tv';

export interface Genre {
  id: number;
  name: string;
}

export interface Paged<T> {
  page: number;
  results: T[];
  total_pages: number;
  total_results: number;
}

export interface Video {
  id: string;
  key: string;
  name: string;
  site: string;
  type: string;
  official?: boolean;
  published_at?: string;
}

export interface CastMember {
  id: number;
  name: string;
  character?: string;
  profile_path: string | null;
  order?: number;
}

export interface Season {
  id: number;
  name: string;
  overview?: string;
  season_number: number;
  episode_count: number;
  air_date: string | null;
  poster_path: string | null;
}

export interface Episode {
  id: number;
  name: string;
  overview?: string;
  season_number: number;
  episode_number: number;
  air_date: string | null;
  runtime?: number | null;
  still_path: string | null;
  vote_average?: number;
}

export interface SeasonDetail {
  id: number;
  name: string;
  overview?: string;
  season_number: number;
  episodes: Episode[];
}

export interface Collection {
  id: number;
  name: string;
  overview?: string;
  poster_path: string | null;
  backdrop_path: string | null;
  parts?: MediaSummary[];
}

export interface MediaSummary {
  id: number;
  media_type?: MediaType | 'person';
  title?: string;
  name?: string;
  original_title?: string;
  original_name?: string;
  overview?: string;
  poster_path: string | null;
  backdrop_path: string | null;
  vote_average?: number;
  vote_count?: number;
  release_date?: string;
  first_air_date?: string;
  genre_ids?: number[];
  popularity?: number;
  adult?: boolean;
  original_language?: string;
}

export interface MediaDetail extends MediaSummary {
  tagline?: string;
  runtime?: number | null;
  episode_run_time?: number[];
  genres?: Genre[];
  status?: string;
  number_of_seasons?: number;
  number_of_episodes?: number;
  seasons?: Season[];
  credits?: { cast: CastMember[] };
  videos?: { results: Video[] };
  similar?: Paged<MediaSummary>;
  recommendations?: Paged<MediaSummary>;
  belongs_to_collection?: Collection | null;
  next_episode_to_air?: Episode | null;
  last_episode_to_air?: Episode | null;
}

export interface LibraryItem {
  id: string;
  tmdbId: number;
  mediaType: MediaType;
  status: 'watchlist' | 'watching' | 'watched';
  season: number;
  episode: number;
  progress: number;
  positionSeconds: number;
  title: string;
  posterPath: string | null;
  rating: number | null;
  year: string | null;
  updatedAt: string;
  createdAt?: string;
}

export interface User {
  id: string;
  email: string;
  username: string;
  avatar: string;
  createdAt: string;
}

export interface WatchEvent {
  id: string;
  tmdbId: number;
  mediaType: MediaType;
  title: string;
  posterPath: string | null;
  season: number | null;
  episode: number | null;
  createdAt: string;
}

export type ImageSize = 'w92' | 'w154' | 'w185' | 'w300' | 'w342' | 'w500' | 'w780' | 'w1280' | 'original';

export function titleOf(item: Pick<MediaSummary, 'title' | 'name'> | { title?: string; name?: string }): string {
  return item.title || item.name || 'Untitled';
}

export function yearOf(item: { release_date?: string; first_air_date?: string }): string {
  const date = item.release_date || item.first_air_date;
  return date ? date.slice(0, 4) : '';
}

export function ratingOf(item: { vote_average?: number }): number | null {
  if (!item.vote_average) return null;
  return Math.round(item.vote_average * 10) / 10;
}

export function mediaTypeOf(item: MediaSummary): MediaType {
  if (item.media_type === 'tv') return 'tv';
  if (item.media_type === 'movie') return 'movie';
  return item.first_air_date ? 'tv' : 'movie';
}

export function img(path: string | null | undefined, size: ImageSize = 'w342'): string {
  return path ? `/img/${size}${path}` : '';
}

export function stillUrl(path: string | null | undefined): string {
  return img(path, 'w300');
}

export interface CardData {
  id: number;
  mediaType: MediaType;
  title: string;
  posterPath: string | null;
  rating: number | null;
  year: string;
}

export function toCardData(item: MediaSummary, fallbackType?: MediaType): CardData {
  return {
    id: item.id,
    mediaType: fallbackType ?? mediaTypeOf(item),
    title: titleOf(item),
    posterPath: item.poster_path,
    rating: ratingOf(item),
    year: yearOf(item),
  };
}

export function libraryToCard(item: LibraryItem): CardData {
  return {
    id: item.tmdbId,
    mediaType: item.mediaType,
    title: item.title,
    posterPath: item.posterPath,
    rating: item.rating,
    year: item.year ?? '',
  };
}

export function trailerOf(detail?: MediaDetail): Video | null {
  const videos = detail?.videos?.results ?? [];
  return (
    videos.find((video) => video.site === 'YouTube' && video.type === 'Trailer' && video.official) ||
    videos.find((video) => video.site === 'YouTube' && video.type === 'Trailer') ||
    videos.find((video) => video.site === 'YouTube' && video.type === 'Teaser') ||
    null
  );
}

export function detailPath(type: MediaType, id: number): string {
  return `/${type}/${id}`;
}

export function playPath(type: MediaType, id: number, season?: number, episode?: number): string {
  const params = new URLSearchParams({ play: 'true' });
  if (type === 'tv') {
    params.set('s', String(season ?? 1));
    params.set('e', String(episode ?? 1));
  }
  return `/${type}/${id}?${params.toString()}`;
}

export function episodeLabel(season?: number | null, episode?: number | null): string {
  if (!season || !episode) return '';
  return `S${season} E${episode}`;
}

/** TMDB API helpers - all requests go through the Watchy server proxy. */
export const tmdbApi = {
  trending: (window: 'day' | 'week') => tmdbGet<Paged<MediaSummary>>(`trending/all/${window}`),
  trendingMovies: (window: 'day' | 'week') => tmdbGet<Paged<MediaSummary>>(`trending/movie/${window}`),
  trendingTv: (window: 'day' | 'week') => tmdbGet<Paged<MediaSummary>>(`trending/tv/${window}`),
  popular: (type: MediaType, page = 1) => tmdbGet<Paged<MediaSummary>>(`${type}/popular`, { page }),
  topRated: (type: MediaType, page = 1) => tmdbGet<Paged<MediaSummary>>(`${type}/top_rated`, { page }),
  onTheAir: (page = 1) => tmdbGet<Paged<MediaSummary>>('tv/on_the_air', { page }),
  detail: <T = MediaDetail>(type: MediaType, id: number) =>
    tmdbGet<T>(`${type}/${id}`, {
      append_to_response: 'credits,videos,similar,recommendations',
    }),
  season: (id: number, seasonNumber: number) =>
    tmdbGet<SeasonDetail>(`tv/${id}/season/${seasonNumber}`),
  collection: (id: number) => tmdbGet<Collection & { parts: MediaSummary[] }>(`collection/${id}`),
  search: (query: string, type: 'multi' | MediaType = 'multi', page = 1) =>
    tmdbGet<Paged<MediaSummary>>(`search/${type}`, { query, page, include_adult: 'false' }),
  discover: (type: MediaType, params: Record<string, string | number | undefined>, page = 1) =>
    tmdbGet<Paged<MediaSummary>>(`discover/${type}`, { ...params, page }),
  genres: (type: MediaType) => tmdbGet<{ genres: Genre[] }>(`genre/${type}/list`),
};
