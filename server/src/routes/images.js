import { Router } from 'express';
import { Readable } from 'node:stream';
import { config } from '../config.js';
import { asyncHandler } from '../lib/http.js';

export const imageRouter = Router();

const ALLOWED_SIZES = new Set(['w45', 'w92', 'w154', 'w185', 'w300', 'w342', 'w500', 'w780', 'w1280', 'original']);

imageRouter.get(
  '/:size/*',
  asyncHandler(async (req, res) => {
    const { size } = req.params;
    const filePath = String(req.params[0] || '');
    if (!ALLOWED_SIZES.has(size) || !/^[A-Za-z0-9._-]+\.(jpg|jpeg|png|webp)$/i.test(filePath)) {
      return res.status(404).json({ error: 'Image not found.' });
    }

    const upstreamUrl = `${config.tmdbImageBase}/${size}/${filePath}`;
    let upstream;
    try {
      upstream = await fetch(upstreamUrl, {
        headers: { Accept: 'image/webp,image/jpeg,image/png,*/*' },
        signal: AbortSignal.timeout(15000),
      });
    } catch {
      return res.status(504).json({ error: 'Image CDN is unreachable.' });
    }

    if (!upstream.ok || !upstream.body) {
      return res.status(upstream.status === 404 ? 404 : 502).json({ error: 'Image not available.' });
    }

    res.setHeader('Content-Type', upstream.headers.get('content-type') || 'image/jpeg');
    res.setHeader('Cache-Control', 'public, max-age=604800, immutable');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    const length = upstream.headers.get('content-length');
    if (length) res.setHeader('Content-Length', length);

    Readable.fromWeb(upstream.body).on('error', () => res.end()).pipe(res);
  })
);
