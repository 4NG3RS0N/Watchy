import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import type { LibraryPayload } from '../lib/api';
import type { CardData, LibraryItem, MediaType } from '../lib/tmdb';
import { useAuth } from './AuthProvider';

interface LibraryContextValue {
  items: LibraryItem[];
  isLoading: boolean;
  error: Error | null;
  pendingKey: string | null;
  get: (tmdbId: number, mediaType: MediaType) => LibraryItem | undefined;
  toggleWatchlist: (card: CardData) => Promise<void>;
  toggleWatched: (card: CardData) => Promise<void>;
  save: (payload: LibraryPayload) => Promise<void>;
  remove: (id: string) => Promise<void>;
  refresh: () => Promise<void>;
}

const LibraryContext = createContext<LibraryContextValue | null>(null);

function keyOf(tmdbId: number, mediaType: MediaType) {
  return `${mediaType}:${tmdbId}`;
}

export function LibraryProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [pendingKey, setPendingKey] = useState<string | null>(null);

  const query = useQuery({
    queryKey: ['library'],
    queryFn: () => api.library(),
    enabled: Boolean(user),
    staleTime: 30_000,
  });

  const saveMutation = useMutation({
    mutationFn: (payload: LibraryPayload) => api.saveLibrary(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['library'] });
    },
  });

  const removeMutation = useMutation({
    mutationFn: (id: string) => api.removeLibrary(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['library'] });
    },
  });

  const items = query.data?.items ?? [];

  const map = useMemo(() => {
    const lookup = new Map<string, LibraryItem>();
    for (const item of items) lookup.set(keyOf(item.tmdbId, item.mediaType), item);
    return lookup;
  }, [items]);

  const get = useCallback(
    (tmdbId: number, mediaType: MediaType) => map.get(keyOf(tmdbId, mediaType)),
    [map]
  );

  const withPending = useCallback(async (pending: string, action: () => Promise<unknown>) => {
    setPendingKey(pending);
    try {
      await action();
    } finally {
      setPendingKey(null);
    }
  }, []);

  const toggleWatchlist = useCallback(
    async (card: CardData) => {
      const existing = map.get(keyOf(card.id, card.mediaType));
      await withPending(keyOf(card.id, card.mediaType), async () => {
        if (existing?.status === 'watchlist') {
          await removeMutation.mutateAsync(existing.id);
        } else {
          await saveMutation.mutateAsync({
            tmdbId: card.id,
            mediaType: card.mediaType,
            title: card.title,
            posterPath: card.posterPath,
            rating: card.rating,
            year: card.year,
            status: 'watchlist',
          });
        }
      });
    },
    [map, removeMutation, saveMutation, withPending]
  );

  const toggleWatched = useCallback(
    async (card: CardData) => {
      const existing = map.get(keyOf(card.id, card.mediaType));
      await withPending(keyOf(card.id, card.mediaType), async () => {
        if (existing?.status === 'watched') {
          await removeMutation.mutateAsync(existing.id);
        } else {
          await saveMutation.mutateAsync({
            tmdbId: card.id,
            mediaType: card.mediaType,
            title: card.title,
            posterPath: card.posterPath,
            rating: card.rating,
            year: card.year,
            status: 'watched',
          });
        }
      });
    },
    [map, removeMutation, saveMutation, withPending]
  );

  const save = useCallback(
    async (payload: LibraryPayload) => {
      await withPending(keyOf(payload.tmdbId, payload.mediaType), () => saveMutation.mutateAsync(payload));
    },
    [saveMutation, withPending]
  );

  const remove = useCallback(
    async (id: string) => {
      await withPending(id, () => removeMutation.mutateAsync(id));
    },
    [removeMutation, withPending]
  );

  const refresh = useCallback(async () => {
    await query.refetch();
  }, [query]);

  const value = useMemo<LibraryContextValue>(
    () => ({
      items,
      isLoading: query.isLoading,
      error: (query.error as Error | null) ?? null,
      pendingKey,
      get,
      toggleWatchlist,
      toggleWatched,
      save,
      remove,
      refresh,
    }),
    [items, query.isLoading, query.error, pendingKey, get, toggleWatchlist, toggleWatched, save, remove, refresh]
  );

  return <LibraryContext.Provider value={value}>{children}</LibraryContext.Provider>;
}

export function useLibrary(): LibraryContextValue {
  const context = useContext(LibraryContext);
  if (!context) throw new Error('useLibrary must be used inside <LibraryProvider>');
  return context;
}
