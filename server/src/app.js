import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { config } from './config.js';
import { authRouter } from './routes/auth.js';
import { meRouter } from './routes/me.js';
import { libraryRouter } from './routes/library.js';
import { historyRouter } from './routes/history.js';
import { partyRouter } from './routes/party.js';
import { tmdbRouter } from './routes/tmdb.js';
import { imageRouter } from './routes/images.js';
import { sendError } from './lib/http.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const clientDist = path.resolve(__dirname, '../../client/dist');

export const app = express();

app.set('trust proxy', 1);
app.disable('x-powered-by');

app.use(
  helmet({
    crossOriginEmbedderPolicy: false,
    contentSecurityPolicy: {
      useDefaults: false,
      directives: {
        'default-src': ["'self'"],
        'base-uri': ["'self'"],
        'script-src': ["'self'"],
        'style-src': ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
        'font-src': ["'self'", 'https://fonts.gstatic.com', 'data:'],
        'img-src': ["'self'", 'data:', 'blob:'],
        'connect-src': ["'self'"],
        'frame-src': ['https://www.youtube.com', 'https://www.youtube-nocookie.com', 'https://www.vidy.st', 'https:'],
        'media-src': ["'self'", 'https://www.vidy.st'],
        'object-src': ["'none'"],
        'form-action': ["'self'"],
        'frame-ancestors': ["'self'"],
      },
    },
  })
);
app.use(
  cors({
    origin(origin, callback) {
      // Same-origin requests (the normal case on Vercel) send no Origin header.
      if (!origin) return callback(null, true);
      const allowed = new Set([config.clientUrl.replace(/\/$/, '')]);
      if (process.env.VERCEL_URL) allowed.add(`https://${process.env.VERCEL_URL}`);
      return callback(null, allowed.has(origin.replace(/\/$/, '')));
    },
    credentials: true,
  })
);
app.use(compression());
app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, name: 'Watchy', version: '1.0', tmdbConfigured: Boolean(config.tmdbApiKey) });
});

app.use('/api/auth', authRouter);
app.use('/api/me', meRouter);
app.use('/api/library', libraryRouter);
app.use('/api/history', historyRouter);
app.use('/api/party', partyRouter);
app.use('/api/tmdb', tmdbRouter);
app.use('/img', imageRouter);

app.get('/sitemap.xml', (_req, res) => {
  const base = config.clientUrl.replace(/\/$/, '');
  const routes = [
    '/',
    '/browse/movie',
    '/browse/tv',
    '/search',
    '/help',
    '/legal/terms',
    '/legal/privacy',
    '/legal/dmca',
  ];
  const urls = routes
    .map((route) => `  <url><loc>${base}${route}</loc><changefreq>daily</changefreq></url>`)
    .join('\n');
  res.type('application/xml').send(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`
  );
});

app.get('/robots.txt', (_req, res) => {
  const base = config.clientUrl.replace(/\/$/, '');
  res.type('text/plain').send(
    `User-agent: *\nAllow: /\nDisallow: /library\nDisallow: /login\nDisallow: /signup\n\nSitemap: ${base}/sitemap.xml\n`
  );
});

// API/image misses should never fall through to the SPA shell.
app.use(['/api', '/img'], (_req, res) => sendError(res, 404, 'Not found.'));

if (fs.existsSync(clientDist)) {
  app.use(
    express.static(clientDist, {
      index: false,
      maxAge: '1h',
      setHeaders: (res, filePath) => {
        if (filePath.endsWith('index.html')) res.setHeader('Cache-Control', 'no-cache');
      },
    })
  );

  app.get('*', (_req, res) => {
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

// Error handler
app.use((error, _req, res, _next) => {
  if (error?.type === 'entity.parse.failed') {
    return sendError(res, 400, 'Invalid JSON body.', 'BAD_JSON');
  }
  if (error?.name === 'ValidationError') {
    return sendError(res, 400, 'Some of the information provided is invalid.', 'VALIDATION_ERROR');
  }
  if (!config.isProd) console.error('[watchy]', error);
  return sendError(res, 500, 'Something went wrong on our side. Please try again.', 'SERVER_ERROR');
});

// Vercel imports this file as a serverless handler (see ../../api/index.js).
export default app;
