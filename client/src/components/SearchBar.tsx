import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent as ReactKeyboardEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { AnimatePresence, motion } from 'framer-motion';
import { img, ratingOf, titleOf, tmdbApi, yearOf } from '../lib/tmdb';
import type { MediaSummary } from '../lib/tmdb';
import { useDebounce, useLockBodyScroll, useRecentSearches } from '../hooks';
import { cn } from '../lib/utils';
import { ChevronRightIcon, CloseIcon, SearchIcon, StarIcon } from './icons';
import { Skeleton } from './Skeleton';

type Filter = 'all' | 'movie' | 'tv';

const FILTERS: Array<{ value: Filter; label: string }> = [
  { value: 'all', label: 'All' },
  { value: 'movie', label: 'Movies' },
  { value: 'tv', label: 'Shows' },
];

function useSearchSuggestions(query: string, enabled: boolean) {
  const debounced = useDebounce(query, 300);
  const trimmed = debounced.trim();
  const result = useQuery({
    queryKey: ['search', 'suggest', trimmed],
    queryFn: () => tmdbApi.search(trimmed),
    enabled: enabled && trimmed.length >= 2,
    staleTime: 5 * 60 * 1000,
  });

  const results = useMemo(
    () =>
      (result.data?.results ?? []).filter(
        (item): item is MediaSummary & { media_type: 'movie' | 'tv' } =>
          item.media_type === 'movie' || item.media_type === 'tv'
      ),
    [result.data]
  );

  return { results, trimmed, isFetching: result.isFetching, error: result.error as Error | null };
}

function FilterChips({ value, onChange }: { value: Filter; onChange: (value: Filter) => void }) {
  return (
    <div className="flex items-center gap-1" role="tablist" aria-label="Filter search results">
      {FILTERS.map((filter) => (
        <button
          key={filter.value}
          type="button"
          role="tab"
          aria-selected={value === filter.value}
          onClick={() => onChange(filter.value)}
          className={cn(
            'rounded-full px-3 py-1 text-xs font-semibold transition',
            value === filter.value
              ? 'bg-white text-ink'
              : 'text-zinc-400 hover:bg-white/10 hover:text-white'
          )}
        >
          {filter.label}
        </button>
      ))}
    </div>
  );
}

function SuggestionRow({
  item,
  active,
  idPrefix,
  index,
  onHover,
  onSelect,
}: {
  item: MediaSummary;
  active: boolean;
  idPrefix: string;
  index: number;
  onHover: () => void;
  onSelect: () => void;
}) {
  const type = item.media_type === 'tv' ? 'Show' : 'Movie';
  const rating = ratingOf(item);
  const poster = img(item.poster_path, 'w92');

  return (
    <button
      type="button"
      role="option"
      id={`${idPrefix}-option-${index}`}
      aria-selected={active}
      onMouseEnter={onHover}
      onClick={onSelect}
      className={cn(
        'flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition',
        active ? 'bg-white/[0.08]' : 'hover:bg-white/[0.05]'
      )}
    >
      {poster ? (
        <img src={poster} alt="" loading="lazy" className="h-14 w-10 shrink-0 rounded-md bg-surface2 object-cover" />
      ) : (
        <span className="h-14 w-10 shrink-0 rounded-md bg-surface2" aria-hidden="true" />
      )}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium text-white">{titleOf(item)}</span>
        <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-zinc-400">
          <span>{yearOf(item) || '—'}</span>
          <span className="rounded border border-white/10 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-zinc-400">
            {type}
          </span>
          {rating ? (
            <span className="inline-flex items-center gap-1 text-zinc-300">
              <StarIcon className="h-3 w-3 text-accent" />
              {rating.toFixed(1)}
            </span>
          ) : null}
        </span>
      </span>
    </button>
  );
}

function RecentSearches({
  recent,
  onPick,
  onClear,
}: {
  recent: string[];
  onPick: (query: string) => void;
  onClear: () => void;
}) {
  if (recent.length === 0) {
    return (
      <p className="px-3 py-6 text-center text-sm text-zinc-500">
        Search movies and TV shows. Press <span className="text-zinc-300">/</span> from anywhere to focus search.
      </p>
    );
  }
  return (
    <div className="px-1 py-1">
      <div className="flex items-center justify-between px-2 py-1">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">Recent searches</span>
        <button type="button" onClick={onClear} className="text-[11px] font-medium text-zinc-500 hover:text-white">
          Clear
        </button>
      </div>
      <ul className="mt-1">
        {recent.map((entry) => (
          <li key={entry}>
            <button
              type="button"
              onClick={() => onPick(entry)}
              className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-sm text-zinc-300 hover:bg-white/[0.05] hover:text-white"
            >
              <SearchIcon className="h-3.5 w-3.5 text-zinc-500" />
              {entry}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function SuggestionsBody({
  query,
  loading,
  error,
  suggestions,
  active,
  idPrefix,
  onActive,
  onSelect,
  recent,
  onRecent,
  onClearRecent,
  onSeeAll,
}: {
  query: string;
  loading: boolean;
  error: Error | null;
  suggestions: MediaSummary[];
  active: number;
  idPrefix: string;
  onActive: (index: number) => void;
  onSelect: (item: MediaSummary) => void;
  recent: string[];
  onRecent: (query: string) => void;
  onClearRecent: () => void;
  onSeeAll: () => void;
}) {
  if (query.length < 2) {
    return <RecentSearches recent={recent} onPick={onRecent} onClear={onClearRecent} />;
  }

  if (loading) {
    return (
      <div className="space-y-2 p-2">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="flex items-center gap-3 px-1 py-1">
            <Skeleton className="h-14 w-10 rounded-md" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-3 w-3/4" />
              <Skeleton className="h-2.5 w-1/3" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (error) {
    return <p className="px-4 py-6 text-center text-sm text-zinc-400">{error.message}</p>;
  }

  if (suggestions.length === 0) {
    return (
      <p className="px-4 py-8 text-center text-sm text-zinc-400">
        No movies or shows found for “{query}”. Try a different title.
      </p>
    );
  }

  return (
    <div role="listbox" id={`${idPrefix}-listbox`} aria-label="Search suggestions" className="space-y-0.5">
      {suggestions.map((item, index) => (
        <SuggestionRow
          key={`${item.media_type}-${item.id}`}
          item={item}
          index={index}
          active={active === index}
          idPrefix={idPrefix}
          onHover={() => onActive(index)}
          onSelect={() => onSelect(item)}
        />
      ))}
      <button
        type="button"
        onClick={onSeeAll}
        className="mt-1 flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium text-zinc-200 transition hover:bg-white/[0.06] hover:text-white"
      >
        <span className="truncate">See all results for “{query}”</span>
        <ChevronRightIcon className="h-4 w-4 shrink-0" />
      </button>
    </div>
  );
}

export function HeaderSearch() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [active, setActive] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const { recent, add, clear } = useRecentSearches();
  const { results, trimmed, isFetching, error } = useSearchSuggestions(query, open);

  const suggestions = useMemo(
    () => (filter === 'all' ? results : results.filter((item) => item.media_type === filter)).slice(0, 8),
    [results, filter]
  );

  const close = useCallback(() => {
    setOpen(false);
    setQuery('');
    setActive(-1);
    inputRef.current?.blur();
  }, []);

  useEffect(() => {
    if (open) {
      const frame = requestAnimationFrame(() => inputRef.current?.focus());
      return () => cancelAnimationFrame(frame);
    }
    return undefined;
  }, [open]);

  useEffect(() => {
    setActive(-1);
  }, [query, filter]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const typing =
        target instanceof HTMLElement &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable);
      if (event.key === '/' && !typing && window.matchMedia('(min-width: 768px)').matches) {
        event.preventDefault();
        setOpen(true);
      }
      if (event.key === 'Escape' && open) {
        event.preventDefault();
        close();
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, close]);

  useEffect(() => {
    const onPointerDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, []);

  const goToTitle = (item: MediaSummary) => {
    const type = item.media_type === 'tv' ? 'tv' : 'movie';
    close();
    navigate(`/${type}/${item.id}`);
  };

  const seeAll = () => {
    const q = query.trim();
    if (!q) return;
    add(q);
    close();
    navigate(`/search?q=${encodeURIComponent(q)}&type=${filter}`);
  };

  const pickRecent = (value: string) => {
    setQuery(value);
    add(value);
    inputRef.current?.focus();
  };

  const onInputKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActive((current) => Math.min(current + 1, suggestions.length - 1));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActive((current) => Math.max(current - 1, -1));
    } else if (event.key === 'Enter') {
      event.preventDefault();
      if (active >= 0 && suggestions[active]) goToTitle(suggestions[active]);
      else seeAll();
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <div
        className={cn(
          'flex items-center overflow-hidden rounded-full border transition-all duration-200',
          open
            ? 'w-[300px] border-white/15 bg-surface2 xl:w-[360px]'
            : 'w-10 border-transparent hover:bg-white/[0.06]'
        )}
      >
        <button
          type="button"
          aria-label={open ? 'Search' : 'Open search'}
          onClick={() => (open ? inputRef.current?.focus() : setOpen(true))}
          className="flex h-10 w-10 shrink-0 items-center justify-center text-zinc-300 transition hover:text-white"
        >
          <SearchIcon className="h-[18px] w-[18px]" />
        </button>
        {open ? (
          <input
            ref={inputRef}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={onInputKeyDown}
            placeholder="Search movies and shows"
            className="h-10 w-full min-w-0 bg-transparent pr-2 text-sm text-white placeholder:text-zinc-500 focus:outline-none"
            role="combobox"
            aria-expanded={open}
            aria-controls="watchy-search-listbox"
            aria-autocomplete="list"
            aria-activedescendant={active >= 0 ? `watchy-search-option-${active}` : undefined}
            type="search"
            enterKeyHint="search"
            autoComplete="off"
          />
        ) : null}
        {open && query ? (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              inputRef.current?.focus();
            }}
            aria-label="Clear search"
            className="mr-1.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-zinc-400 hover:bg-white/10 hover:text-white"
          >
            <CloseIcon className="h-3.5 w-3.5" />
          </button>
        ) : null}
      </div>

      <AnimatePresence>
        {open ? (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.16 }}
            className="absolute right-0 top-12 z-50 w-[360px] overflow-hidden rounded-2xl border border-white/10 bg-surface shadow-card xl:w-[420px]"
          >
            <div className="flex items-center justify-between border-b border-white/10 px-3 py-2">
              <FilterChips value={filter} onChange={setFilter} />
              <span className="text-[10px] uppercase tracking-wider text-zinc-500">Esc</span>
            </div>
            <div className="max-h-[62vh] overflow-y-auto p-1.5">
              <SuggestionsBody
                query={trimmed}
                loading={isFetching && suggestions.length === 0}
                error={error}
                suggestions={suggestions}
                active={active}
                idPrefix="watchy-search"
                onActive={setActive}
                onSelect={goToTitle}
                recent={recent}
                onRecent={pickRecent}
                onClearRecent={clear}
                onSeeAll={seeAll}
              />
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

export function SearchOverlay({ open, onClose }: { open: boolean; onClose: () => void }) {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [active, setActive] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const { recent, add, clear } = useRecentSearches();
  const { results, trimmed, isFetching, error } = useSearchSuggestions(query, open);

  useLockBodyScroll(open);

  const suggestions = useMemo(
    () => (filter === 'all' ? results : results.filter((item) => item.media_type === filter)).slice(0, 8),
    [results, filter]
  );

  useEffect(() => {
    if (!open) return undefined;
    const frame = requestAnimationFrame(() => inputRef.current?.focus());
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open, onClose]);

  useEffect(() => {
    setActive(-1);
  }, [query, filter]);

  const goToTitle = (item: MediaSummary) => {
    const type = item.media_type === 'tv' ? 'tv' : 'movie';
    onClose();
    navigate(`/${type}/${item.id}`);
  };

  const seeAll = () => {
    const q = query.trim();
    if (!q) return;
    add(q);
    onClose();
    navigate(`/search?q=${encodeURIComponent(q)}&type=${filter}`);
  };

  const onInputKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActive((current) => Math.min(current + 1, suggestions.length - 1));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActive((current) => Math.max(current - 1, -1));
    } else if (event.key === 'Enter') {
      event.preventDefault();
      if (active >= 0 && suggestions[active]) goToTitle(suggestions[active]);
      else seeAll();
    }
  };

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          className="fixed inset-x-0 bottom-0 top-0 z-[80] flex flex-col bg-ink/[0.98] backdrop-blur-xl lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Search Watchy"
        >
          <div className="safe-top border-b border-white/10">
            <div className="container-px flex h-16 items-center gap-3">
              <SearchIcon className="h-5 w-5 shrink-0 text-zinc-400" />
              <input
                ref={inputRef}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={onInputKeyDown}
                placeholder="Search movies and shows"
                className="h-12 min-w-0 flex-1 bg-transparent text-base text-white placeholder:text-zinc-500 focus:outline-none"
                role="combobox"
                aria-expanded
                aria-controls="watchy-mobile-search-listbox"
                aria-autocomplete="list"
                aria-activedescendant={active >= 0 ? `watchy-mobile-search-option-${active}` : undefined}
                type="search"
                enterKeyHint="search"
                autoComplete="off"
              />
              <button
                type="button"
                onClick={onClose}
                aria-label="Close search"
                className="flex h-9 w-9 items-center justify-center rounded-full text-zinc-300 hover:bg-white/10 hover:text-white"
              >
                <CloseIcon />
              </button>
            </div>
          </div>

          <div className="container-px flex items-center justify-between border-b border-white/10 py-3">
            <FilterChips value={filter} onChange={setFilter} />
            <span className="text-[10px] uppercase tracking-wider text-zinc-500">Esc</span>
          </div>

          <div className="container-px flex-1 overflow-y-auto py-2 pb-[max(2rem,env(safe-area-inset-bottom))]">
            <SuggestionsBody
              query={trimmed}
              loading={isFetching && suggestions.length === 0}
              error={error}
              suggestions={suggestions}
              active={active}
              idPrefix="watchy-mobile-search"
              onActive={setActive}
              onSelect={goToTitle}
              recent={recent}
              onRecent={(value) => {
                setQuery(value);
                add(value);
                inputRef.current?.focus();
              }}
              onClearRecent={clear}
              onSeeAll={seeAll}
            />
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
