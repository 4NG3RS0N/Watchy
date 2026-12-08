import { Router } from 'express';
import { WatchEvent } from '../models/WatchEvent.js';
import { requireAuth, requireDatabase } from '../middleware/auth.js';
import { asyncHandler } from '../lib/http.js';

export const historyRouter = Router();

historyRouter.use(requireAuth);
historyRouter.use(requireDatabase);

historyRouter.get(
  '/',
  asyncHandler(async (req, res) => {
    const limit = Math.min(Math.max(Number(req.query.limit) || 60, 1), 100);
    const events = await WatchEvent.find({ userId: req.userId }).sort({ createdAt: -1 }).limit(limit);
    return res.json({ items: events.map((event) => event.toJSON()) });
  })
);
