import jwt from 'jsonwebtoken';
import { config } from '../config.js';

export const ACCESS_COOKIE = 'watchy_at';
export const REFRESH_COOKIE = 'watchy_rt';

const ACCESS_TTL_MS = 15 * 60 * 1000;
const REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function cookieOptions(maxAge) {
  return {
    httpOnly: true,
    secure: config.isProd,
    sameSite: config.isProd ? 'none' : 'lax',
    path: '/',
    maxAge,
  };
}

export function signAccessToken(userId) {
  return jwt.sign({ sub: userId, type: 'access' }, config.jwtSecret, { expiresIn: '15m' });
}

export function signRefreshToken(userId) {
  return jwt.sign({ sub: userId, type: 'refresh' }, config.jwtSecret, { expiresIn: '7d' });
}

export function setAuthCookies(res, userId) {
  res.cookie(ACCESS_COOKIE, signAccessToken(userId), cookieOptions(ACCESS_TTL_MS));
  res.cookie(REFRESH_COOKIE, signRefreshToken(userId), cookieOptions(REFRESH_TTL_MS));
}

export function clearAuthCookies(res) {
  const base = { httpOnly: true, secure: config.isProd, sameSite: config.isProd ? 'none' : 'lax', path: '/' };
  res.clearCookie(ACCESS_COOKIE, base);
  res.clearCookie(REFRESH_COOKIE, base);
}
