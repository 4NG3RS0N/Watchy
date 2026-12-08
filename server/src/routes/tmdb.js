import { Router } from 'express';
import { tmdb, TmdbError } from '../lib/tmdb.js';
import { asyncHandler } from '../lib/http.js';
import { apiLimiter } from '../lib/rateLimit.js';

export const tmdbRouter = Router();

tmdbRouter.use(apiLimiter);

/**
 * Only the endpoints Watchy actually needs. Anything else is rejected so the
 * server-side key cannot be used as an open TMDB proxy.
 */
const ALLOWED = [
  /^trending\/(all|movie|tv)\/(day|week)$/,
  /^(movie|tv)\/(popular|top_rated|upcoming|now_playing|airing_today|on_the_air)$/,
  /^(movie|tv)\/\d+$/,
  /^(movie|tv)\/\d+\/(credits|videos|similar|recommendations|images)$/,
  /^(movie|tv)\/\d+\/season\/\d+$/,
  /^collection\/\d+$/,
  /^search\/(multi|movie|tv)$/,
  /^discover\/(movie|tv)$/,
  /^genre\/(movie|tv)\/list$/,
];

const ALLOWED_PARAMS = new Set([
  'query',
  'page',
  'language',
  'include_adult',
  'with_genres',
  'without_genres',
  'with_original_language',
  'with_watch_providers',
  'watch_region',
  'with_watch_monetization_types',
  'sort_by',
  'vote_average.gte',
  'vote_average.lte',
  'vote_count.gte',
  'primary_release_date.gte',
  'primary_release_date.lte',
  'first_air_date.gte',
  'first_air_date.lte',
  'release_date.gte',
  'release_date.lte',
  'air_date.gte',
  'air_date.lte',
  'with_runtime.gte',
  'with_runtime.lte',
  'certification',
  'certification_country',
  'region',
  'append_to_response',
  'year',
  'first_air_date_year',
]);

tmdbRouter.get(
  '/*',
  asyncHandler(async (req, res) => {
    const path = String(req.params[0] || '').replace(/^\/+|\/+$/g, '');
    if (!path || path.includes('..') || !ALLOWED.some((pattern) => pattern.test(path))) {
      return res.status(404).json({ error: 'Unknown TMDB route.' });
    }

    const params = {};
    for (const [key, value] of Object.entries(req.query)) {
      if (!ALLOWED_PARAMS.has(key)) continue;
      if (Array.isArray(value)) params[key] = value[value.length - 1];
      else if (value !== undefined && value !== null) params[key] = String(value);
    }

    try {
      const data = await tmdb(path, params);
      res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
      return res.json(data);
    } catch (error) {
      if (error instanceof TmdbError) {
        return res.status(error.status).json({ error: error.message, code: 'TMDB_ERROR' });
      }
      throw error;
    }
  })
);
