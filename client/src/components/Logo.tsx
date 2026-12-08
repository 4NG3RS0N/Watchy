import { Link } from 'react-router-dom';
import { cn } from '../lib/utils';

export function LogoMark({ className = 'h-8 w-8' }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="watchy-mark" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ef4444" />
          <stop offset="100%" stopColor="#991b1b" />
        </linearGradient>
      </defs>
      <rect width="48" height="48" rx="14" fill="url(#watchy-mark)" />
      <path
        d="M12 16.5 20.2 33 24 24.4 27.8 33 36 16.5"
        fill="none"
        stroke="white"
        strokeWidth="3.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Logo({ className, onClick }: { className?: string; onClick?: () => void }) {
  return (
    <Link
      to="/"
      onClick={onClick}
      aria-label="Watchy home"
      className={cn('group inline-flex shrink-0 items-center gap-2.5', className)}
    >
      <LogoMark className="h-8 w-8 transition-transform duration-300 group-hover:-rotate-6" />
      <span className="text-[22px] font-extrabold leading-none tracking-[-0.04em] text-white">
        Watchy<span className="text-accent">.</span>
      </span>
    </Link>
  );
}
