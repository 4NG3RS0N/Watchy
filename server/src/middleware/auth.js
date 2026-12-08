import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { config } from '../config.js';
import { ACCESS_COOKIE } from '../lib/tokens.js';
import { databaseReady } from '../db.js';

function readAccessPayload(req) {
  const token = req.cookies?.[ACCESS_COOKIE];
  if (!token) return null;
  try {
    const payload = jwt.verify(token, config.jwtSecret);
    if (payload.type !== 'access' || !payload.sub) return null;
    return payload;
  } catch {
    return null;
  }
}

export function requireAuth(req, res, next) {
  const token = req.cookies?.[ACCESS_COOKIE];
  if (!token) {
    return res.status(401).json({ error: 'You need to sign in to do that.', code: 'UNAUTHENTICATED' });
  }
  try {
    const payload = jwt.verify(token, config.jwtSecret);
    if (payload.type !== 'access' || !payload.sub) throw new Error('bad token');
    req.userId = payload.sub;
    return next();
  } catch (error) {
    const code = error.name === 'TokenExpiredError' ? 'TOKEN_EXPIRED' : 'INVALID_TOKEN';
    return res.status(401).json({ error: 'Your session has expired. Please sign in again.', code });
  }
}

export function optionalAuth(req, _res, next) {
  const payload = readAccessPayload(req);
  if (payload) req.userId = payload.sub;
  next();
}

/** Reject DB-backed requests with a clear 503 instead of buffering forever. */
export function requireDatabase(_req, res, next) {
  if (!databaseReady() || mongoose.connection.readyState !== 1) {
    return res.status(503).json({
      error: 'The database is not available. Start MongoDB or check MONGO_URI, then try again.',
      code: 'DB_UNAVAILABLE',
    });
  }
  return next();
}
