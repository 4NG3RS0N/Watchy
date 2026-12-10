import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// A single .env lives in the project root so the client can share VITE_* vars.
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const isProd = process.env.NODE_ENV === 'production';

// On Vercel the public site URL is available even when CLIENT_URL is not set.
const clientUrl =
  process.env.CLIENT_URL || (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : 'http://localhost:5173');

export const config = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd,
  port: Number(process.env.PORT) || 4000,
  mongoUri: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/watchy',
  jwtSecret: process.env.JWT_SECRET || 'watchy-insecure-development-secret-change-me',
  clientUrl,
  tmdbApiKey: process.env.TMDB_API_KEY || '',
  tmdbBaseUrl: 'https://api.themoviedb.org/3',
  tmdbImageBase: 'https://image.tmdb.org/t/p',
  tmdbCacheTtlMs: 8 * 60 * 1000,
};

if (!isProd && !process.env.JWT_SECRET) {
  console.warn('[watchy] JWT_SECRET is not set - using an insecure development fallback.');
}
if (!config.tmdbApiKey) {
  console.warn('[watchy] TMDB_API_KEY is not set - TMDB routes will return 503 until it is configured.');
}
