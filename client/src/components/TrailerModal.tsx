import { useEffect } from 'react';
import type { Video } from '../lib/tmdb';
import { useLockBodyScroll } from '../hooks';
import { CloseIcon } from './icons';

export function TrailerModal({ video, onClose }: { video: Video; onClose: () => void }) {
  useLockBodyScroll(true);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label={`${video.name} trailer`}
      onClick={onClose}
    >
      <div className="w-full max-w-5xl" onClick={(event) => event.stopPropagation()}>
        <div className="mb-3 flex items-center justify-between gap-4">
          <p className="truncate text-sm font-medium text-white">{video.name}</p>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close trailer"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/20 text-white transition hover:bg-white/10"
          >
            <CloseIcon />
          </button>
        </div>
        <div className="relative aspect-video overflow-hidden rounded-xl bg-black shadow-card">
          <iframe
            src={`https://www.youtube.com/embed/${video.key}?autoplay=1&rel=0`}
            title={video.name}
            className="absolute inset-0 h-full w-full"
            frameBorder="0"
            allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            referrerPolicy="origin"
          />
        </div>
      </div>
    </div>
  );
}
