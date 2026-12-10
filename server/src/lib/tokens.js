import jwt from 'jsonwebtoken';
import { config } from '../config.js';

export const ACCESS_COOKIE = 'watchy_at';
export const REFRESH_COOKIE = 'watchy_rt';

const ACCESS_TTL_MS = 15 * 60 * 1000;
const REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1000;

/** True when this request arrived over HTTPS (directly or through a proxy). */
function isHttps(req) {
  if (!req) return false;
  if (req.secure) return true;
  const proto = String(req.headers?.['x-forwarded-proto'] || '').split(',')[0].trim();
  return proto === 'https';
}

/**
 * Cookies stay SameSite=Lax (and not Secure) on local HTTP dev so the app keeps
 * working over http://localhost. In production on HTTPS they are Secure and
 * SameSite=None, which also covers a cross-site CLIENT_URL.
 */
function cookieOptions(req, maxAge) {
  const crossSite = config.isProd && isHttps(req);
  const options = {
    httpOnly: true,
    secure: crossSite,
    sameSite: crossSite ? 'none' : 'lax',
    path: '/',
  };
  if (maxAge !== undefined) options.maxAge = maxAge;
  return options;
}

export function signAccessToken(userId) {
  return jwt.sign({ sub: userId, type: 'access' }, config.jwtSecret, { expiresIn: '15m' });
}

export function signRefreshToken(userId) {
  return jwt.sign({ sub: userId, type: 'refresh' }, config.jwtSecret, { expiresIn: '7d' });
}

export function setAuthCookies(res, userId, req) {
  res.cookie(ACCESS_COOKIE, signAccessToken(userId), cookieOptions(req, ACCESS_TTL_MS));
  res.cookie(REFRESH_COOKIE, signRefreshToken(userId), cookieOptions(req, REFRESH_TTL_MS));
}

export function clearAuthCookies(res, req) {
  const base = cookieOptions(req);
  res.clearCookie(ACCESS_COOKIE, base);
  res.clearCookie(REFRESH_COOKIE, base);
}
