import { Router } from 'express';
import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';
import { optionalAuth } from '../middleware/auth.js';
import { asyncHandler } from '../lib/http.js';
import { databaseReady } from '../db.js';
import { config } from '../config.js';
import { REFRESH_COOKIE, setAuthCookies } from '../lib/tokens.js';

export const meRouter = Router();

meRouter.get(
  '/',
  optionalAuth,
  asyncHandler(async (req, res) => {
    res.setHeader('Cache-Control', 'private, no-store');
    if (!databaseReady()) return res.json({ user: null });

    let userId = req.userId;

    // If the 15-minute access token has expired, transparently mint a new pair
    // from the refresh cookie so a returning visitor stays signed in.
    if (!userId) {
      const refreshToken = req.cookies?.[REFRESH_COOKIE];
      if (refreshToken) {
        try {
          const payload = jwt.verify(refreshToken, config.jwtSecret);
          if (payload.type === 'refresh' && payload.sub) {
            userId = payload.sub;
            setAuthCookies(res, userId);
          }
        } catch {
          /* fall through to signed-out */
        }
      }
    }

    if (!userId) return res.json({ user: null });
    const user = await User.findById(userId);
    return res.json({ user: user ? user.toPublic() : null });
  })
);
