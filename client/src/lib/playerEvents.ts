import { PLAYER_BASE } from './config';

/**
 * PLAYER EVENT BRIDGE
 * --------------------
 * The vidy.st docs (https://www.vidy.st/doc) say the player posts JSON strings
 * to window.parent. PLAYER_EVENT timeupdate payloads include currentTime and
 * duration in seconds; we use them for real resume points and progress bars.
 *
 * This is the single place that understands the third-party event contract.
 * If vidy.st changes its message shape, update only this function.
 */
export interface PlayerProgressEvent {
  /** Current playback position in seconds. */
  seconds: number;
  /** Total duration in seconds. */
  duration: number;
}

function asNumber(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function extractProgress(raw: unknown): PlayerProgressEvent | null {
  if (!raw || typeof raw !== 'object') return null;
  const payload = raw as Record<string, unknown>;
  const nested =
    payload.data && typeof payload.data === 'object' ? (payload.data as Record<string, unknown>) : null;

  const eventName = payload.event ?? nested?.event;
  const type = payload.type ?? nested?.type;
  const isTimeUpdate = eventName === 'timeupdate' || type === 'timeupdate';
  if (!isTimeUpdate) return null;

  const currentTime = asNumber(payload.currentTime) ?? asNumber(nested?.currentTime);
  const duration = asNumber(payload.duration) ?? asNumber(nested?.duration);
  if (currentTime === null || duration === null || duration <= 0) return null;

  return {
    seconds: Math.min(Math.max(currentTime, 0), duration),
    duration,
  };
}

/**
 * Listen for vidy.st playback progress. Returns an unsubscribe function.
 * Only messages from the configured player origin are accepted.
 */
export function watchPlayerProgress(onProgress: (event: PlayerProgressEvent) => void): () => void {
  let playerOrigin = '';
  try {
    playerOrigin = new URL(PLAYER_BASE).origin;
  } catch {
    return () => undefined;
  }

  const handler = (event: MessageEvent) => {
    if (event.origin !== playerOrigin) return;
    if (typeof event.data !== 'string') return;

    let parsed: unknown;
    try {
      parsed = JSON.parse(event.data);
    } catch {
      return;
    }

    const progress = extractProgress(parsed);
    if (progress) onProgress(progress);
  };

  window.addEventListener('message', handler);
  return () => window.removeEventListener('message', handler);
}
