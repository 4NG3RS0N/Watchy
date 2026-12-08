import type { ReactNode } from 'react';
import { AlertIcon, RefreshIcon } from './icons';

export function Spinner({ className = 'h-6 w-6' }: { className?: string }) {
  return (
    <svg className={`animate-spin text-accent ${className}`} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.2" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

export function LoadingBlock({ label = 'Loading' }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-3 py-16 text-sm text-zinc-400" role="status">
      <Spinner />
      <span>{label}</span>
    </div>
  );
}

export function ErrorState({
  title = 'Something went wrong',
  message,
  onRetry,
  retryLabel = 'Try again',
}: {
  title?: string;
  message?: string;
  onRetry?: () => void;
  retryLabel?: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-white/10 bg-surface px-6 py-14 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-accent/10 text-accent">
        <AlertIcon className="h-6 w-6" />
      </span>
      <h3 className="mt-4 text-base font-semibold text-white">{title}</h3>
      {message ? <p className="mt-2 max-w-md text-sm text-zinc-400">{message}</p> : null}
      {onRetry ? (
        <button type="button" className="btn-secondary mt-6" onClick={onRetry}>
          <RefreshIcon className="h-4 w-4" />
          {retryLabel}
        </button>
      ) : null}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  message,
  children,
}: {
  icon?: ReactNode;
  title: string;
  message?: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/10 px-6 py-16 text-center">
      {icon ? (
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white/[0.05] text-zinc-400">
          {icon}
        </span>
      ) : null}
      <h3 className="mt-4 text-base font-semibold text-white">{title}</h3>
      {message ? <p className="mt-2 max-w-sm text-sm text-zinc-400">{message}</p> : null}
      {children ? <div className="mt-6">{children}</div> : null}
    </div>
  );
}
