import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { config } from '../config.js';
import { User } from '../models/User.js';
import { clearAuthCookies, REFRESH_COOKIE, setAuthCookies } from '../lib/tokens.js';
import { authLimiter } from '../lib/rateLimit.js';
import { asyncHandler, sendError, sendZodError } from '../lib/http.js';
import { requireDatabase } from '../middleware/auth.js';

export const authRouter = Router();

authRouter.use(requireDatabase);
authRouter.use(authLimiter);

const emailField = z
  .string({ required_error: 'Email is required.' })
  .trim()
  .toLowerCase()
  .email('Enter a valid email address.');

const signupSchema = z.object({
  email: emailField,
  username: z
    .string({ required_error: 'Username is required.' })
    .trim()
    .min(3, 'Username must be at least 3 characters.')
    .max(24, 'Username must be 24 characters or fewer.')
    .regex(/^[a-zA-Z0-9_]+$/, 'Username can only use letters, numbers and underscores.'),
  password: z
    .string({ required_error: 'Password is required.' })
    .min(8, 'Password must be at least 8 characters.')
    .max(72, 'Password must be 72 characters or fewer.')
    .regex(/[A-Za-z]/, 'Password must include at least one letter.')
    .regex(/[0-9]/, 'Password must include at least one number.'),
});

authRouter.post(
  '/signup',
  asyncHandler(async (req, res) => {
    const parsed = signupSchema.safeParse(req.body);
    if (!parsed.success) return sendZodError(res, parsed);
    const { email, username, password } = parsed.data;

    const existing = await User.findOne({ $or: [{ email }, { username: new RegExp(`^${username}$`, 'i') }] }).lean();
    if (existing) {
      const field = existing.email === email ? 'email' : 'username';
      return sendError(
        res,
        409,
        field === 'email' ? 'An account with that email already exists.' : 'That username is already taken.',
        'ACCOUNT_EXISTS'
      );
    }

    const passwordHash = await bcrypt.hash(password, 12);
    let user;
    try {
      user = await User.create({ email, username, passwordHash });
    } catch (error) {
      if (error.code === 11000) {
        return sendError(res, 409, 'An account with that email or username already exists.', 'ACCOUNT_EXISTS');
      }
      throw error;
    }

    setAuthCookies(res, user._id.toString(), req);
    return res.status(201).json({ user: user.toPublic() });
  })
);

const loginSchema = z.object({
  email: emailField,
  password: z.string({ required_error: 'Password is required.' }).min(1, 'Password is required.'),
});

authRouter.post(
  '/login',
  asyncHandler(async (req, res) => {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) return sendZodError(res, parsed);
    const { email, password } = parsed.data;

    const user = await User.findOne({ email }).select('+passwordHash');
    const valid = user ? await bcrypt.compare(password, user.passwordHash) : false;
    if (!user || !valid) {
      return sendError(res, 401, 'Incorrect email or password.', 'INVALID_CREDENTIALS');
    }

    setAuthCookies(res, user._id.toString(), req);
    return res.json({ user: user.toPublic() });
  })
);

authRouter.post(
  '/refresh',
  asyncHandler(async (req, res) => {
    const token = req.cookies?.[REFRESH_COOKIE];
    if (!token) return sendError(res, 401, 'Not signed in.', 'UNAUTHENTICATED');
    let payload;
    try {
      payload = jwt.verify(token, config.jwtSecret);
    } catch {
      clearAuthCookies(res, req);
      return sendError(res, 401, 'Your session has expired. Please sign in again.', 'INVALID_REFRESH');
    }
    if (payload.type !== 'refresh' || !payload.sub) {
      clearAuthCookies(res, req);
      return sendError(res, 401, 'Your session has expired. Please sign in again.', 'INVALID_REFRESH');
    }
    const user = await User.findById(payload.sub);
    if (!user) {
      clearAuthCookies(res, req);
      return sendError(res, 401, 'Account not found.', 'UNAUTHENTICATED');
    }
    setAuthCookies(res, user._id.toString(), req);
    return res.json({ user: user.toPublic() });
  })
);

authRouter.post('/logout', (req, res) => {
  clearAuthCookies(res, req);
  return res.status(204).end();
});
