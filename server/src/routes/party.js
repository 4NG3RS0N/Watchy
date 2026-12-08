import { Router } from 'express';
import { randomInt } from 'node:crypto';
import { z } from 'zod';
import { WatchParty } from '../models/WatchParty.js';
import { requireAuth, requireDatabase } from '../middleware/auth.js';
import { writeLimiter } from '../lib/rateLimit.js';
import { asyncHandler, sendError, sendZodError } from '../lib/http.js';

export const partyRouter = Router();

// A watch party is only reachable by signed-in accounts.
partyRouter.use(requireAuth);
partyRouter.use(requireDatabase);

// No 0/O/1/I so codes can be read out loud without mistakes.
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const CODE_LENGTH = 6;
const MAX_PARTICIPANTS = 25;

const createSchema = z.object({
  tmdbId: z.coerce.number({ invalid_type_error: 'tmdbId must be a number.' }).int().positive(),
  mediaType: z.enum(['movie', 'tv'], { errorMap: () => ({ message: 'mediaType must be movie or tv.' }) }),
  title: z.string({ required_error: 'title is required.' }).trim().min(1).max(300),
  posterPath: z.string().max(300).nullable().optional(),
  rating: z.coerce.number().min(0).max(10).nullable().optional(),
  year: z.string().max(10).nullable().optional(),
  season: z.coerce.number().int().min(1).max(100).nullable().optional(),
  episode: z.coerce.number().int().min(1).max(10000).nullable().optional(),
});

function makeCode() {
  let code = '';
  for (let index = 0; index < CODE_LENGTH; index += 1) {
    code += CODE_ALPHABET[randomInt(0, CODE_ALPHABET.length)];
  }
  return code;
}

function normaliseCode(value) {
  const code = String(value || '').trim().toUpperCase();
  return /^[A-Z0-9]{4,12}$/.test(code) ? code : null;
}

function findParty(code, populate = true) {
  const query = WatchParty.findOne({ code });
  if (!populate) return query;
  return query.populate('host', 'username avatar').populate('participants.user', 'username avatar');
}

function serialise(party, viewerId) {
  const viewer = String(viewerId);
  const host = party.host && party.host.username ? party.host : null;
  const participants = (party.participants || [])
    .map((entry) => {
      const person = entry.user;
      if (!person || !person.username) return null;
      return {
        id: person._id.toString(),
        username: person.username,
        avatar: person.avatar || '',
        joinedAt: entry.joinedAt,
      };
    })
    .filter(Boolean);

  const isHost = Boolean(host && host._id.toString() === viewer);

  return {
    code: party.code,
    host: host
      ? { id: host._id.toString(), username: host.username, avatar: host.avatar || '' }
      : null,
    participants,
    tmdbId: party.tmdbId,
    mediaType: party.mediaType,
    title: party.title,
    posterPath: party.posterPath,
    rating: party.rating,
    year: party.year,
    season: party.season,
    episode: party.episode,
    status: party.status,
    createdAt: party.createdAt,
    isHost,
    isMember: isHost || participants.some((person) => person.id === viewer),
  };
}

partyRouter.post(
  '/',
  writeLimiter,
  asyncHandler(async (req, res) => {
    const parsed = createSchema.safeParse(req.body);
    if (!parsed.success) return sendZodError(res, parsed);
    const data = parsed.data;

    let created = null;
    for (let attempt = 0; attempt < 5 && !created; attempt += 1) {
      try {
        created = await WatchParty.create({
          code: makeCode(),
          host: req.userId,
          participants: [{ user: req.userId }],
          tmdbId: data.tmdbId,
          mediaType: data.mediaType,
          title: data.title,
          posterPath: data.posterPath ?? null,
          rating: data.rating ?? null,
          year: data.year ?? null,
          season: data.mediaType === 'tv' ? data.season ?? null : null,
          episode: data.mediaType === 'tv' ? data.episode ?? null : null,
        });
      } catch (error) {
        // A code collision just means another attempt with a fresh code.
        if (error.code !== 11000) throw error;
      }
    }

    if (!created) return sendError(res, 500, 'Could not create a watch party right now.', 'PARTY_CODE_ERROR');

    const party = await findParty(created.code);
    return res.status(201).json({ party: serialise(party, req.userId) });
  })
);

partyRouter.get(
  '/:code',
  asyncHandler(async (req, res) => {
    const code = normaliseCode(req.params.code);
    if (!code) return sendError(res, 404, 'That watch party could not be found.', 'PARTY_NOT_FOUND');

    const party = await findParty(code);
    if (!party) {
      return sendError(res, 404, 'That watch party does not exist or has expired.', 'PARTY_NOT_FOUND');
    }
    return res.json({ party: serialise(party, req.userId) });
  })
);

partyRouter.post(
  '/:code/join',
  writeLimiter,
  asyncHandler(async (req, res) => {
    const code = normaliseCode(req.params.code);
    if (!code) return sendError(res, 404, 'That watch party could not be found.', 'PARTY_NOT_FOUND');

    const party = await findParty(code, false);
    if (!party) {
      return sendError(res, 404, 'That watch party does not exist or has expired.', 'PARTY_NOT_FOUND');
    }
    if (party.status === 'ended') {
      return sendError(res, 409, 'This watch party has ended.', 'PARTY_ENDED');
    }

    const viewer = String(req.userId);
    const alreadyMember =
      String(party.host) === viewer || party.participants.some((entry) => String(entry.user) === viewer);

    if (!alreadyMember) {
      if (party.participants.length >= MAX_PARTICIPANTS) {
        return sendError(res, 409, 'This watch party is full.', 'PARTY_FULL');
      }
      party.participants.push({ user: req.userId, joinedAt: new Date() });
      await party.save();
    }

    const populated = await findParty(code);
    return res.json({ party: serialise(populated, req.userId) });
  })
);

partyRouter.post(
  '/:code/leave',
  writeLimiter,
  asyncHandler(async (req, res) => {
    const code = normaliseCode(req.params.code);
    if (!code) return sendError(res, 404, 'That watch party could not be found.', 'PARTY_NOT_FOUND');

    const party = await findParty(code, false);
    if (!party) {
      return sendError(res, 404, 'That watch party does not exist or has expired.', 'PARTY_NOT_FOUND');
    }

    const viewer = String(req.userId);
    if (String(party.host) === viewer) {
      // The host leaving ends the party for everyone.
      party.status = 'ended';
    } else {
      party.participants = party.participants.filter((entry) => String(entry.user) !== viewer);
    }
    await party.save();

    const populated = await findParty(code);
    return res.json({ party: serialise(populated, req.userId) });
  })
);

partyRouter.delete(
  '/:code',
  writeLimiter,
  asyncHandler(async (req, res) => {
    const code = normaliseCode(req.params.code);
    if (!code) return sendError(res, 404, 'That watch party could not be found.', 'PARTY_NOT_FOUND');

    const party = await findParty(code, false);
    if (!party) {
      return sendError(res, 404, 'That watch party does not exist or has expired.', 'PARTY_NOT_FOUND');
    }
    if (String(party.host) !== String(req.userId)) {
      return sendError(res, 403, 'Only the host can end this watch party.', 'FORBIDDEN');
    }

    party.status = 'ended';
    await party.save();
    return res.status(204).end();
  })
);
