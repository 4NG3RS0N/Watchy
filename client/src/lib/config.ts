import type { MediaType } from './tmdb';

/** Vivid Watchy accent, also used as the default player colour. */
export const ACCENT_HEX = 'DC2626';

export const PLAYER_BASE = import.meta.env.VITE_PLAYER_BASE || 'https://www.vidy.st';

export const PLAYER_BASE_LABEL = PLAYER_BASE.replace(/^https?:\/\//, '').replace(/\/$/, '');

export const SITE_NAME = 'Watchy';

export const DEFAULT_DESCRIPTION =
  'Watchy is a cinematic way to discover movies and TV shows. Browse trending titles, build your watchlist and keep watching where you left off.';

export interface ProviderRow {
  id: number;
  name: string;
  title: string;
  mediaType: MediaType;
}

/**
 * Provider rows on Home. Add any TMDB watch provider id here and a new row
 * appears automatically (region is configurable below).
 */
export const WATCH_REGION = 'US';

export const PROVIDER_ROWS: ProviderRow[] = [
  { id: 8, name: 'Netflix', title: 'Only on Netflix', mediaType: 'movie' },
  { id: 337, name: 'Disney+', title: 'Only on Disney+', mediaType: 'movie' },
  { id: 1899, name: 'Max', title: 'Only on Max', mediaType: 'movie' },
  { id: 9, name: 'Prime Video', title: 'Only on Prime Video', mediaType: 'movie' },
];

export interface GenreLink {
  id: number;
  name: string;
  slug: string;
}

export const MOVIE_GENRE_LINKS: GenreLink[] = [
  { id: 35, name: 'Comedy', slug: 'comedy' },
  { id: 28, name: 'Action', slug: 'action' },
  { id: 18, name: 'Drama', slug: 'drama' },
  { id: 27, name: 'Horror', slug: 'horror' },
  { id: 10749, name: 'Romance', slug: 'romance' },
  { id: 12, name: 'Adventure', slug: 'adventure' },
  { id: 878, name: 'Science Fiction', slug: 'science-fiction' },
  { id: 53, name: 'Thriller', slug: 'thriller' },
  { id: 16, name: 'Animation', slug: 'animation' },
  { id: 80, name: 'Crime', slug: 'crime' },
  { id: 14, name: 'Fantasy', slug: 'fantasy' },
  { id: 9648, name: 'Mystery', slug: 'mystery' },
  { id: 99, name: 'Documentary', slug: 'documentary' },
  { id: 10751, name: 'Family', slug: 'family' },
  { id: 36, name: 'History', slug: 'history' },
  { id: 10402, name: 'Music', slug: 'music' },
  { id: 10752, name: 'War', slug: 'war' },
  { id: 37, name: 'Western', slug: 'western' },
];

export const TV_GENRE_LINKS: GenreLink[] = [
  { id: 10759, name: 'Action & Adventure', slug: 'action-and-adventure' },
  { id: 10765, name: 'Sci-Fi & Fantasy', slug: 'sci-fi-and-fantasy' },
  { id: 10764, name: 'Reality', slug: 'reality' },
  { id: 10762, name: 'Kids', slug: 'kids' },
  { id: 10763, name: 'News', slug: 'news' },
  { id: 10767, name: 'Talk', slug: 'talk' },
  { id: 10768, name: 'War & Politics', slug: 'war-and-politics' },
];

export const YEAR_OPTIONS = [
  { value: 'any', label: 'Any year' },
  { value: '2026', label: '2026' },
  { value: '2025', label: '2025' },
  { value: '2024', label: '2024' },
  { value: '2020s', label: '2020s' },
  { value: '2010s', label: '2010s' },
  { value: '2000s', label: '2000s' },
  { value: '1990s', label: '1990s' },
  { value: 'classic', label: 'Before 1990' },
];

export const SORT_OPTIONS = [
  { value: 'popularity.desc', label: 'Most popular' },
  { value: 'vote_average.desc', label: 'Highest rated' },
  { value: 'newest', label: 'Newest' },
];

export const LANGUAGE_OPTIONS = [
  { value: 'any', label: 'Any language' },
  { value: 'en', label: 'English' },
  { value: 'hi', label: 'Hindi' },
  { value: 'es', label: 'Spanish' },
  { value: 'fr', label: 'French' },
  { value: 'de', label: 'German' },
  { value: 'ja', label: 'Japanese' },
  { value: 'ko', label: 'Korean' },
  { value: 'zh', label: 'Chinese' },
  { value: 'ar', label: 'Arabic' },
  { value: 'tr', label: 'Turkish' },
];

export const NAV_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'Movies', to: '/browse/movie' },
  { label: 'Shows', to: '/browse/tv' },
] as const;

export const API_URL = 'https://www.vidy.st/';
