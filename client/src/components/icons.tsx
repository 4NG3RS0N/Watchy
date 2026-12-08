import type { SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement>;

const base = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  viewBox: '0 0 24 24',
  'aria-hidden': true,
};

export function PlayIcon({ className = 'h-5 w-5', ...props }: IconProps) {
  return (
    <svg {...base} className={className} {...props}>
      <path d="M7 5.5v13l11-6.5-11-6.5Z" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function PlusIcon({ className = 'h-5 w-5', ...props }: IconProps) {
  return (
    <svg {...base} className={className} {...props}>
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

export function CheckIcon({ className = 'h-5 w-5', ...props }: IconProps) {
  return (
    <svg {...base} className={className} {...props}>
      <path d="m5 13 4 4L19 7" />
    </svg>
  );
}

export function StarIcon({ className = 'h-4 w-4', ...props }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden className={className} {...props}>
      <path d="M12 2.6l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5-5.8-3.1-5.8 3.1 1.1-6.5L2.6 9.4l6.5-.9L12 2.6Z" />
    </svg>
  );
}

export function SearchIcon({ className = 'h-5 w-5', ...props }: IconProps) {
  return (
    <svg {...base} className={className} {...props}>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m16 16 4 4" />
    </svg>
  );
}

export function MenuIcon({ className = 'h-6 w-6', ...props }: IconProps) {
  return (
    <svg {...base} className={className} {...props}>
      <path d="M4 7h16M4 12h16M4 17h16" />
    </svg>
  );
}

export function CloseIcon({ className = 'h-5 w-5', ...props }: IconProps) {
  return (
    <svg {...base} className={className} {...props}>
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  );
}

export function ChevronLeftIcon({ className = 'h-5 w-5', ...props }: IconProps) {
  return (
    <svg {...base} className={className} {...props}>
      <path d="m14.5 5-7 7 7 7" />
    </svg>
  );
}

export function ChevronRightIcon({ className = 'h-5 w-5', ...props }: IconProps) {
  return (
    <svg {...base} className={className} {...props}>
      <path d="m9.5 5 7 7-7 7" />
    </svg>
  );
}

export function ChevronDownIcon({ className = 'h-4 w-4', ...props }: IconProps) {
  return (
    <svg {...base} className={className} {...props}>
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

export function BookmarkIcon({ className = 'h-5 w-5', ...props }: IconProps) {
  return (
    <svg {...base} className={className} {...props}>
      <path d="M7 4h10a1 1 0 0 1 1 1v15l-6-4-6 4V5a1 1 0 0 1 1-1Z" />
    </svg>
  );
}

export function EyeIcon({ className = 'h-5 w-5', ...props }: IconProps) {
  return (
    <svg {...base} className={className} {...props}>
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

export function ClockIcon({ className = 'h-5 w-5', ...props }: IconProps) {
  return (
    <svg {...base} className={className} {...props}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5V12l3 2" />
    </svg>
  );
}

export function TrashIcon({ className = 'h-5 w-5', ...props }: IconProps) {
  return (
    <svg {...base} className={className} {...props}>
      <path d="M4 7h16M9 7V5h6v2M6 7l1 13h10l1-13" />
    </svg>
  );
}

export function ExternalLinkIcon({ className = 'h-4 w-4', ...props }: IconProps) {
  return (
    <svg {...base} className={className} {...props}>
      <path d="M14 4h6v6M20 4l-8 8" />
      <path d="M19 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5" />
    </svg>
  );
}

export function UserIcon({ className = 'h-5 w-5', ...props }: IconProps) {
  return (
    <svg {...base} className={className} {...props}>
      <circle cx="12" cy="8" r="3.5" />
      <path d="M5 20c0-3.5 3.1-5.5 7-5.5s7 2 7 5.5" />
    </svg>
  );
}

export function LogOutIcon({ className = 'h-5 w-5', ...props }: IconProps) {
  return (
    <svg {...base} className={className} {...props}>
      <path d="M15 4h3a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-3M10 8l-4 4 4 4M6 12h10" />
    </svg>
  );
}

export function AlertIcon({ className = 'h-5 w-5', ...props }: IconProps) {
  return (
    <svg {...base} className={className} {...props}>
      <path d="M12 3 2.8 20h18.4L12 3Z" />
      <path d="M12 9v5M12 17h.01" />
    </svg>
  );
}

export function FilmIcon({ className = 'h-5 w-5', ...props }: IconProps) {
  return (
    <svg {...base} className={className} {...props}>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4" />
    </svg>
  );
}

export function TvIcon({ className = 'h-5 w-5', ...props }: IconProps) {
  return (
    <svg {...base} className={className} {...props}>
      <rect x="3" y="6" width="18" height="12" rx="2" />
      <path d="m8 2 4 4 4-4" />
    </svg>
  );
}

export function RefreshIcon({ className = 'h-5 w-5', ...props }: IconProps) {
  return (
    <svg {...base} className={className} {...props}>
      <path d="M20 11a8 8 0 1 0-2.3 5.7" />
      <path d="M20 5v6h-6" />
    </svg>
  );
}

export function InfoIcon({ className = 'h-5 w-5', ...props }: IconProps) {
  return (
    <svg {...base} className={className} {...props}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 11v5M12 8h.01" />
    </svg>
  );
}
