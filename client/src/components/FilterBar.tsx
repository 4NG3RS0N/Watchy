import type { GenreLink } from '../lib/config';
import { LANGUAGE_OPTIONS, SORT_OPTIONS, YEAR_OPTIONS } from '../lib/config';
import { cn } from '../lib/utils';

export interface BrowseFilters {
  genre: string;
  year: string;
  sort: string;
  language: string;
}

interface FilterBarProps {
  genres: GenreLink[];
  values: BrowseFilters;
  onChange: (patch: Partial<BrowseFilters>) => void;
  onClear: () => void;
  count?: number;
}

function Select({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: Array<{ value: string; label: string }>;
  onChange: (value: string) => void;
}) {
  return (
    <label className="flex min-w-0 flex-1 flex-col gap-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-zinc-500 sm:flex-none">
      {label}
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="w-full rounded-lg border border-white/10 bg-surface2 px-3 py-2 text-sm font-medium text-zinc-200 transition focus:border-accent/60 focus:outline-none focus:ring-2 focus:ring-accent/25 sm:w-auto sm:min-w-[132px]"
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function FilterBar({ genres, values, onChange, onClear, count }: FilterBarProps) {
  const hasFilters =
    values.genre !== 'any' || values.year !== 'any' || values.language !== 'any' || values.sort !== 'popularity.desc';

  return (
    <div className="rounded-2xl border border-white/10 bg-surface p-4">
      <div className="flex flex-wrap items-end gap-3">
        <Select
          label="Genre"
          value={values.genre}
          onChange={(genre) => onChange({ genre })}
          options={[
            { value: 'any', label: 'All genres' },
            { value: '4k', label: '4K (new & rated)' },
            ...genres.map((genre) => ({ value: genre.slug, label: genre.name })),
          ]}
        />
        <Select
          label="Year"
          value={values.year}
          onChange={(year) => onChange({ year })}
          options={YEAR_OPTIONS}
        />
        <Select
          label="Sort by"
          value={values.sort}
          onChange={(sort) => onChange({ sort })}
          options={SORT_OPTIONS}
        />
        <Select
          label="Language"
          value={values.language}
          onChange={(language) => onChange({ language })}
          options={LANGUAGE_OPTIONS}
        />
        <button
          type="button"
          onClick={onClear}
          className={cn(
            'ml-auto rounded-lg px-3 py-2 text-xs font-semibold transition',
            hasFilters ? 'text-zinc-300 hover:bg-white/[0.06] hover:text-white' : 'invisible'
          )}
        >
          Clear filters
        </button>
      </div>
      {typeof count === 'number' ? (
        <p className="mt-3 text-[11px] text-zinc-500">
          {count.toLocaleString()} title{count === 1 ? '' : 's'} loaded
        </p>
      ) : null}
    </div>
  );
}
