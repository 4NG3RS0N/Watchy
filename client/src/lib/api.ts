import type { LibraryItem, MediaType, User, WatchEvent } from './tmdb';

export class ApiError extends Error {
  status: number;
  code?: string;
  field?: string;

  constructor(message: string, status = 500, code?: string, field?: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.field = field;
  }
}

let refreshPromise: Promise<boolean> | null = null;

async function refreshSession(): Promise<boolean> {
  if (!refreshPromise) {
    refreshPromise = fetch('/api/auth/refresh', { method: 'POST', credentials: 'include' })
      .then((res) => res.ok)
      .catch(() => false)
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

async function request<T>(path: string, init: RequestInit = {}, allowRefresh = true): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, {
      credentials: 'include',
      ...init,
      headers: {
        ...(init.body ? { 'Content-Type': 'application/json' } : {}),
        ...(init.headers || {}),
      },
    });
  } catch {
    throw new ApiError('Network error. Check your connection and try again.', 0, 'NETWORK');
  }

  if (response.status === 401 && allowRefresh && !path.startsWith('/api/auth/')) {
    const refreshed = await refreshSession();
    if (refreshed) return request<T>(path, init, false);
  }

  if (!response.ok) {
    const data = (await response.json().catch(() => null)) as
      | { error?: string; code?: string; field?: string }
      | null;
    throw new ApiError(data?.error || 'Something went wrong. Please try again.', response.status, data?.code, data?.field);
  }

  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

export type TmdbParams = Record<string, string | number | undefined | null>;

export function tmdbGet<T>(path: string, params: TmdbParams = {}): Promise<T> {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue;
    search.set(key, String(value));
  }
  const query = search.toString();
  return request<T>(`/api/tmdb/${path.replace(/^\/+/, '')}${query ? `?${query}` : ''}`);
}

export interface LibraryPayload {
  tmdbId: number;
  mediaType: MediaType;
  title: string;
  posterPath?: string | null;
  rating?: number | null;
  year?: string | null;
  status?: 'watchlist' | 'watching' | 'watched';
  season?: number;
  episode?: number;
  progress?: number;
  positionSeconds?: number;
}

export interface ProgressPayload extends LibraryPayload {
  season?: number;
  episode?: number;
  progress?: number;
  positionSeconds?: number;
}

export interface PartyPerson {
  id: string;
  username: string;
  avatar: string;
  joinedAt?: string;
}

export interface WatchParty {
  code: string;
  host: PartyPerson | null;
  participants: PartyPerson[];
  tmdbId: number;
  mediaType: MediaType;
  title: string;
  posterPath: string | null;
  rating: number | null;
  year: string | null;
  season: number | null;
  episode: number | null;
  status: 'open' | 'ended';
  createdAt: string;
  isHost: boolean;
  isMember: boolean;
}

export interface PartyPayload {
  tmdbId: number;
  mediaType: MediaType;
  title: string;
  posterPath?: string | null;
  rating?: number | null;
  year?: string | null;
  season?: number | null;
  episode?: number | null;
}

export const api = {
  me: () => request<{ user: User | null }>('/api/me'),
  login: (email: string, password: string) =>
    request<{ user: User }>('/api/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
  signup: (email: string, username: string, password: string) =>
    request<{ user: User }>('/api/auth/signup', {
      method: 'POST',
      body: JSON.stringify({ email, username, password }),
    }),
  logout: () => request<void>('/api/auth/logout', { method: 'POST' }),
  library: (status?: string) =>
    request<{ items: LibraryItem[] }>(`/api/library${status ? `?status=${encodeURIComponent(status)}` : ''}`),
  saveLibrary: (payload: LibraryPayload) =>
    request<{ item: LibraryItem }>('/api/library', { method: 'POST', body: JSON.stringify(payload) }),
  patchLibrary: (id: string, payload: Partial<LibraryPayload>) =>
    request<{ item: LibraryItem }>(`/api/library/${id}`, { method: 'PATCH', body: JSON.stringify(payload) }),
  removeLibrary: (id: string) => request<void>(`/api/library/${id}`, { method: 'DELETE' }),
  removeLibraryByTitle: (tmdbId: number, mediaType: MediaType) =>
    request<void>(`/api/library?tmdbId=${tmdbId}&mediaType=${mediaType}`, { method: 'DELETE' }),
  saveProgress: (payload: ProgressPayload) =>
    request<{ item: LibraryItem }>('/api/library/progress', { method: 'POST', body: JSON.stringify(payload) }),
  history: (limit = 60) => request<{ items: WatchEvent[] }>(`/api/history?limit=${limit}`),
  createParty: (payload: PartyPayload) =>
    request<{ party: WatchParty }>('/api/party', { method: 'POST', body: JSON.stringify(payload) }),
  party: (code: string) => request<{ party: WatchParty }>(`/api/party/${encodeURIComponent(code)}`),
  joinParty: (code: string) =>
    request<{ party: WatchParty }>(`/api/party/${encodeURIComponent(code)}/join`, { method: 'POST' }),
  leaveParty: (code: string) =>
    request<{ party: WatchParty }>(`/api/party/${encodeURIComponent(code)}/leave`, { method: 'POST' }),
  endParty: (code: string) =>
    request<void>(`/api/party/${encodeURIComponent(code)}`, { method: 'DELETE' }),
};
