import { Router } from 'express';
import mongoose from 'mongoose';
import { z } from 'zod';
import { LibraryItem } from '../models/LibraryItem.js';
import { WatchEvent, trimHistory } from '../models/WatchEvent.js';
import { requireAuth, requireDatabase } from '../middleware/auth.js';
import { writeLimiter } from '../lib/rateLimit.js';
import { asyncHandler, sendError, sendZodError } from '../lib/http.js';

export const libraryRouter = Router();

libraryRouter.use(requireAuth);
libraryRouter.use(requireDatabase);

const mediaType = z.enum(['movie', 'tv'], { errorMap: () => ({ message: 'mediaType must be movie or tv.' }) });

const itemFields = {
  tmdbId: z.coerce.number({ invalid_type_error: 'tmdbId must be a number.' }).int().positive(),
  mediaType,
  title: z.string({ required_error: 'title is required.' }).trim().min(1).max(300),
  posterPath: z.string().max(300).nullable().optional(),
  rating: z.coerce.number().min(0).max(10).nullable().optional(),
  year: z.string().max(10).nullable().optional(),
  season: z.coerce.number().int().min(0).max(100).optional(),
  episode: z.coerce.number().int().min(0).max(10000).optional(),
  progress: z.coerce.number().min(0).max(1).optional(),
  positionSeconds: z.coerce.number().min(0).max(86400).optional(),
};

const upsertSchema = z.object({
  ...itemFields,
  status: z.enum(['watchlist', 'watching', 'watched']).default('watchlist'),
});

const patchSchema = z.object({
  status: z.enum(['watchlist', 'watching', 'watched']).optional(),
  season: z.coerce.number().int().min(0).max(100).optional(),
  episode: z.coerce.number().int().min(0).max(10000).optional(),
  progress: z.coerce.number().min(0).max(1).optional(),
  positionSeconds: z.coerce.number().min(0).max(86400).optional(),
  title: z.string().trim().min(1).max(300).optional(),
  posterPath: z.string().max(300).nullable().optional(),
  rating: z.coerce.number().min(0).max(10).nullable().optional(),
  year: z.string().max(10).nullable().optional(),
});

const progressSchema = z
  .object({
    ...itemFields,
  })
  .passthrough();

function serialize(items) {
  return items.map((item) => (typeof item.toJSON === 'function' ? item.toJSON() : item));
}

libraryRouter.get(
  '/',
  asyncHandler(async (req, res) => {
    const status = req.query.status;
    const filter = { userId: req.userId };
    if (status) {
      if (!['watchlist', 'watching', 'watched'].includes(String(status))) {
        return sendError(res, 400, 'Unknown status filter.');
      }
      filter.status = status;
    }
    const items = await LibraryItem.find(filter).sort({ updatedAt: -1 }).limit(500);
    return res.json({ items: serialize(items) });
  })
);

libraryRouter.post(
  '/',
  writeLimiter,
  asyncHandler(async (req, res) => {
    const parsed = upsertSchema.safeParse(req.body);
    if (!parsed.success) return sendZodError(res, parsed);
    const data = parsed.data;

    try {
      const item = await LibraryItem.findOneAndUpdate(
        { userId: req.userId, tmdbId: data.tmdbId, mediaType: data.mediaType },
        {
          $set: {
            status: data.status,
            title: data.title,
            posterPath: data.posterPath ?? null,
            rating: data.rating ?? null,
            year: data.year ?? null,
            ...(data.season !== undefined ? { season: data.season } : {}),
            ...(data.episode !== undefined ? { episode: data.episode } : {}),
            ...(data.progress !== undefined ? { progress: data.progress } : {}),
            ...(data.positionSeconds !== undefined ? { positionSeconds: data.positionSeconds } : {}),
          },
          $setOnInsert: { userId: req.userId, tmdbId: data.tmdbId, mediaType: data.mediaType },
        },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      );
      return res.status(201).json({ item: item.toJSON() });
    } catch (error) {
      if (error.code === 11000) {
        const item = await LibraryItem.findOne({
          userId: req.userId,
          tmdbId: data.tmdbId,
          mediaType: data.mediaType,
        });
        return res.json({ item: item ? item.toJSON() : null });
      }
      throw error;
    }
  })
);

libraryRouter.patch(
  '/:id',
  writeLimiter,
  asyncHandler(async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) return sendError(res, 400, 'Invalid library item id.');
    const parsed = patchSchema.safeParse(req.body);
    if (!parsed.success) return sendZodError(res, parsed);
    if (Object.keys(parsed.data).length === 0) return sendError(res, 400, 'Nothing to update.');

    const item = await LibraryItem.findOneAndUpdate(
      { _id: req.params.id, userId: req.userId },
      { $set: parsed.data },
      { new: true }
    );
    if (!item) return sendError(res, 404, 'Library item not found.');
    return res.json({ item: item.toJSON() });
  })
);

libraryRouter.delete(
  '/:id',
  writeLimiter,
  asyncHandler(async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) return sendError(res, 400, 'Invalid library item id.');
    const deleted = await LibraryItem.findOneAndDelete({ _id: req.params.id, userId: req.userId });
    if (!deleted) return sendError(res, 404, 'Library item not found.');
    return res.status(204).end();
  })
);

libraryRouter.delete(
  '/',
  writeLimiter,
  asyncHandler(async (req, res) => {
    const tmdbId = Number(req.query.tmdbId);
    const type = String(req.query.mediaType || '');
    if (!Number.isFinite(tmdbId) || !['movie', 'tv'].includes(type)) {
      return sendError(res, 400, 'tmdbId and mediaType are required.');
    }
    await LibraryItem.deleteOne({ userId: req.userId, tmdbId, mediaType: type });
    return res.status(204).end();
  })
);

libraryRouter.post(
  '/progress',
  writeLimiter,
  asyncHandler(async (req, res) => {
    const parsed = progressSchema.safeParse(req.body);
    if (!parsed.success) return sendZodError(res, parsed);
    const data = parsed.data;

    const item = await LibraryItem.findOneAndUpdate(
      { userId: req.userId, tmdbId: data.tmdbId, mediaType: data.mediaType },
      {
        $set: {
          status: 'watching',
          title: data.title,
          posterPath: data.posterPath ?? null,
          rating: data.rating ?? null,
          year: data.year ?? null,
          ...(data.season !== undefined ? { season: data.season } : {}),
          ...(data.episode !== undefined ? { episode: data.episode } : {}),
          ...(data.progress !== undefined ? { progress: data.progress } : {}),
          ...(data.positionSeconds !== undefined ? { positionSeconds: data.positionSeconds } : {}),
        },
        $setOnInsert: { userId: req.userId, tmdbId: data.tmdbId, mediaType: data.mediaType },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    await WatchEvent.create({
      userId: req.userId,
      tmdbId: data.tmdbId,
      mediaType: data.mediaType,
      title: data.title,
      posterPath: data.posterPath ?? null,
      season: data.season ?? null,
      episode: data.episode ?? null,
    });
    await trimHistory(req.userId, 100);

    return res.json({ item: item.toJSON() });
  })
);
