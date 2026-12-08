import { useEffect, useState } from 'react';
import { RefreshIcon } from './icons';
import { Spinner } from './States';

export function PlayerFrame({ src, title }: { src: string; title: string }) {
  const [loading, setLoading] = useState(true);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    setLoading(true);
  }, [src, reloadKey]);

  return (
    <div>
      <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-black">
        <iframe
          key={reloadKey}
          src={src}
          title={`${title} player`}
          className="absolute inset-0 h-full w-full"
          frameBorder="0"
          allow="encrypted-media; autoplay *; fullscreen *"
          allowFullScreen
          referrerPolicy="origin"
          onLoad={() => setLoading(false)}
        />
        {loading ? (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black">
            <Spinner className="h-7 w-7" />
            <p className="text-xs text-zinc-400">Loading player…</p>
          </div>
        ) : null}
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-zinc-500">Playback is provided by a third-party player.</p>
        <button type="button" onClick={() => setReloadKey((key) => key + 1)} className="btn-secondary px-3 py-2 text-xs">
          <RefreshIcon className="h-3.5 w-3.5" />
          Reload player
        </button>
      </div>
    </div>
  );
}
