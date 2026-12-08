# Watchy

A dark, cinematic movie and TV discovery app with accounts, personal libraries and third-party playback. Watchy is an original build — its wordmark, layout and copy are its own. Movies and TV series only.

- **Client:** React 18, Vite, TypeScript, React Router, TanStack Query, Tailwind CSS, Framer Motion (light use)
- **Server:** Node, Express, MongoDB + Mongoose, JWT in httpOnly cookies, bcrypt, zod, helmet, CORS, rate limiting
- **Metadata:** TMDB API v3 only, called exclusively from the server with an 8-minute in-memory cache
- **Player:** embedded from [vidy.st](https://www.vidy.st) through `VITE_PLAYER_BASE`

## What is included

- Full-bleed auto-rotating hero (8s, pauses on hover), ranked TOP 10, current & upcoming TV with next-episode data, trending with "Recently added" badges, configurable "Only on …" provider rows (Netflix, Disney+, Max, Prime Video), 4K row, top-rated movies and shows, genre cloud.
- Horizontal snap-scroll rows with desktop hover arrows, skeletons that preserve layout, poster cards with quick Play / Watchlist / Watched actions.
- Debounced (300 ms) search with filtered suggestions, arrow-key navigation, `/` shortcut, mobile full-screen search, type chips, recent searches in local storage, and a dedicated results page with infinite scroll.
- Browse pages for Movies and TV with genre, year, sort and language filters held in the URL, plus `?genres=slug` deep links.
- Detail pages with backdrop, trailer modal, top-billed cast, similar/recommended, movie collections, TV season selector, episode list and per-episode watched checks.
- Auth (signup, login, refresh, logout), password strength meter, protected routes, one-item-per-title library with Continue watching, Watchlist, Watched and History tabs.
- vidy.st player with resume position, season/episode picker, prev/next episode, autoplay-next preference, reload button and postMessage progress tracking.
- Per-page SEO via react-helmet-async, OG/canonical/robots tags, XML sitemap and robots.txt, code-split routes, lazy images and reduced-motion support.
- Watch parties: a signed-in host opens a room for a movie or a specific TV episode, shares a six-character invite link (`/party/ABCD23`) and any other signed-in account can join and watch the same title. Rooms are auth-only; plain playback stays open to guests.
- One shared `<Footer />` rendered by the root layout, so 404, login, signup, legal and player pages all include it.

## Folder tree

```
Watchy/
├── .env.example
├── .gitignore
├── package.json                # npm workspaces + concurrently dev script
├── README.md
├── client/
│   ├── index.html
│   ├── package.json
│   ├── postcss.config.js
│   ├── tailwind.config.js
│   ├── tsconfig.json
│   ├── vite.config.ts
│   ├── public/
│   │   ├── favicon.svg
│   │   ├── robots.txt
│   │   └── tmdb-logo.svg
│   └── src/
│       ├── main.tsx
│       ├── App.tsx             # providers, lazy routes, scroll restore
│       ├── index.css
│       ├── components/
│       │   ├── Card.tsx
│       │   ├── ErrorBoundary.tsx
│       │   ├── FilterBar.tsx
│       │   ├── Footer.tsx
│       │   ├── Header.tsx
│       │   ├── Hero.tsx
│       │   ├── Layout.tsx
│       │   ├── Logo.tsx
│       │   ├── PlayerFrame.tsx
│       │   ├── PlayerView.tsx
│       │   ├── ProtectedRoute.tsx
│       │   ├── Row.tsx
│       │   ├── SearchBar.tsx
│       │   ├── Seo.tsx
│       │   ├── Skeleton.tsx
│       │   ├── States.tsx
│       │   ├── TrailerModal.tsx
│       │   └── icons.tsx
│       ├── context/
│       │   ├── AuthProvider.tsx
│       │   └── LibraryProvider.tsx
│       ├── hooks/
│       │   └── index.ts
│       ├── lib/
│       │   ├── api.ts
│       │   ├── config.ts
│       │   ├── player.ts
│       │   ├── playerEvents.ts
│       │   ├── tmdb.ts
│       │   └── utils.ts
│       └── pages/
│           ├── Browse.tsx
│           ├── Detail.tsx
│           ├── Help.tsx
│           ├── Home.tsx
│           ├── Legal.tsx
│           ├── Library.tsx
│           ├── Login.tsx
│           ├── NotFound.tsx
│           ├── Search.tsx
│           └── Signup.tsx
└── server/
    ├── package.json
    └── src/
        ├── index.js
        ├── app.js
        ├── config.js
        ├── db.js
        ├── lib/
        │   ├── http.js
        │   ├── rateLimit.js
        │   ├── tmdb.js
        │   └── tokens.js
        ├── middleware/auth.js
        ├── models/
        │   ├── LibraryItem.js
        │   ├── User.js
        │   └── WatchEvent.js
        └── routes/
            ├── auth.js
            ├── history.js
            ├── images.js
            ├── library.js
            ├── me.js
            └── tmdb.js
```

## Requirements

- Node.js 20 or newer (tested on Node 26)
- MongoDB 6+ (local or Atlas)
- A TMDB API v3 key — https://www.themoviedb.org/settings/api

## Setup

```bash
npm install                 # installs both workspaces
cp .env.example .env        # Windows: copy .env.example .env
```

Fill `.env`:

```dotenv
TMDB_API_KEY=your_tmdb_v3_key
MONGO_URI=mongodb://127.0.0.1:27017/watchy
JWT_SECRET=some-long-random-string
CLIENT_URL=http://localhost:5173
VITE_PLAYER_BASE=https://www.vidy.st
PORT=4000
NODE_ENV=development
```

Start both processes:

```bash
npm run dev
```

- Client: http://localhost:5173 (Vite proxies `/api`, `/img`, `/sitemap.xml` and `/robots.txt` to the API)
- API: http://127.0.0.1:4000

`GET http://127.0.0.1:4000/api/health` returns `{ ok: true, tmdbConfigured: true|false }`.

### Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Runs the API and Vite client together with concurrently |
| `npm run dev:server` | API only (`node --watch`) |
| `npm run dev:client` | Vite client only |
| `npm run typecheck` | Strict TypeScript check for the client |
| `npm run build` | Type-check and build `client/dist` |
| `npm start` | Starts the API; also serves `client/dist` when present |
| `npm run start -w server` | Same API start without the workspace root |

### Production

```bash
npm run build
NODE_ENV=production npm start
```

The Express app serves the built SPA with a history fallback, so the client and API share an origin (recommended for cookies). Set `CLIENT_URL` to the public origin; the sitemap and robots file use it. In production the auth cookies switch to `SameSite=None; Secure`, so the site must be served over HTTPS.

## Environment variables

| Variable | Used by | Purpose |
| --- | --- | --- |
| `TMDB_API_KEY` | Server | TMDB v3 key. Never sent to the browser. |
| `MONGO_URI` | Server | MongoDB connection string. |
| `JWT_SECRET` | Server | Signs access (15 min) and refresh (7 day) tokens. |
| `CLIENT_URL` | Server | CORS origin and absolute sitemap URLs. |
| `VITE_PLAYER_BASE` | Client | Player base URL, default `https://www.vidy.st`. |
| `PORT` | Server | API port, default `4000` when unset or `0`. |
| `NODE_ENV` | Server | Enables production cookies, reduces logging. |

## API

| Method | Route | Notes |
| --- | --- | --- |
| `POST` | `/api/auth/signup` | `{ email, username, password }`, sets auth cookies |
| `POST` | `/api/auth/login` | `{ email, password }` |
| `POST` | `/api/auth/refresh` | Rotates access + refresh cookies |
| `POST` | `/api/auth/logout` | Clears both cookies |
| `GET` | `/api/me` | Current user or `{ user: null }` |
| `GET` | `/api/library?status=` | All items or one of `watchlist`, `watching`, `watched` |
| `POST` | `/api/library` | Upsert by `(tmdbId, mediaType)` |
| `PATCH` | `/api/library/:id` | Update status, season, episode, progress, metadata |
| `DELETE` | `/api/library/:id` | Remove one item |
| `DELETE` | `/api/library?tmdbId=&mediaType=` | Remove by title key |
| `POST` | `/api/library/progress` | Mark watching, save resume point, append history |
| `GET` | `/api/history?limit=` | Latest 100 events max |
| `POST` | `/api/party` | Create a watch party for a title or episode (auth) |
| `GET` | `/api/party/:code` | Party details plus the viewer's membership (auth) |
| `POST` | `/api/party/:code/join` | Join an open party (idempotent, 25 members max) |
| `POST` | `/api/party/:code/leave` | Leave the party; the host leaving ends it |
| `DELETE` | `/api/party/:code` | Host ends the party |
| `GET` | `/api/tmdb/*` | Allowlisted TMDB proxy, 8-minute memory cache |
| `GET` | `/img/:size/:file` | TMDB image proxy with a 7-day immutable cache header |
| `GET` | `/sitemap.xml`, `/robots.txt` | Generated from `CLIENT_URL` |

TMDB routes are allowlisted (trending, discover, search, details, seasons, collections, genres) and only known query parameters are forwarded. The API key is injected server-side and `api_key` from the client is ignored.

### Data model

- **User** — email (unique), username (unique), bcrypt `passwordHash`, avatar, createdAt.
- **LibraryItem** — `userId`, `tmdbId`, `mediaType`, `status`, `season`, `episode`, `progress` (0-1), `positionSeconds`, title poster/rating/year cache, timestamps. Unique index on `(userId, tmdbId, mediaType)`.
- **WatchEvent** — history entries trimmed to the newest 100 per user after each write.

## Player integration

`src/lib/player.ts` builds every URL:

```
movie:  {BASE}/movie/{tmdbId}
series: {BASE}/tv/{tmdbId}/{season}/{episode}
```

Flags are opt-in and only included when set: `color` (6-digit hex without `#`, defaults to `DC2626`), `progress` (start position **in seconds**), `autoplay`, `nextEpisode`, `episodeSelector`, `autoplayNextEpisode`. Movies default to `autoplay=true`; TV defaults to `nextEpisode=true`, `episodeSelector=true` and the user's autoplay-next preference (toggle in the player). The iframe `allow` attribute is exactly `encrypted-media; autoplay *; fullscreen *`.

Progress tracking:

1. Opening the player writes the last title/season/episode and timestamp immediately, then every 30 seconds while the tab is visible.
2. The player is cross-origin, so `watchPlayerProgress` in `src/lib/playerEvents.ts` listens for the documented vidy.st `PLAYER_EVENT` `timeupdate` postMessage, accepts only messages from the player origin, and records `{ seconds, duration }`.
3. Saves store `progress` (0-1, used for the bar) and `positionSeconds` (seconds, sent back as the `progress` URL flag on return). If no player event arrives, TV progress falls back to episode position in the series.
4. "Watched" remains a manual toggle.

## Notes on SEO, performance and accessibility

- Every page sets a title, description, canonical, robots and OG/Twitter tags; auth, library, search and legal pages are `noindex`.
- Routes are lazy-loaded; images are lazy and proxied with long cache headers; skeletons match final layout.
- Rows and search are keyboard navigable; focus rings use the accent color; `prefers-reduced-motion` disables animation; safe-area insets are respected.

## Assumptions and open questions

**Assumptions**

- `bcryptjs` is used instead of native `bcrypt` (same bcrypt algorithm, no compilation step).
- "4K" is a convenience filter, not a TMDB genre: `/browse/movie?genres=4k` becomes "newest releases rated 7+ with 100+ votes".
- The hero rank is the title's position in the current trending list; the badge is capped at "TOP 10".
- TV `progress` shown on cards is playback fraction when player events exist, otherwise position in the series (episodes before + current episode).
- Per-episode watched checkmarks are a local convenience stored in `localStorage`, not synced to the server. The whole-title Watched toggle is synced.
- One library row per title: adding to Watchlist after watching changes status but keeps season/episode.
- Provider rows use region `US`, language is `en-US`, adult results are excluded.
- The sitemap lists static routes only (no per-title URLs, to avoid unbounded sitemap generation).
- Legal text is placeholder copy for a demo, not legal advice.
- Google sign-in is a disabled stub labelled "Soon".
- No automated test suite ships with this build; verification was a strict typecheck, production build and live API smoke checks.

**Resolved during the build**

- **Progress flag format:** confirmed by https://www.vidy.st/doc — `progress` is a starting position in seconds. It is now used for resume.
- **Player events:** the docs document `postMessage` JSON strings to `window.parent` with `PLAYER_EVENT` timeupdate payloads. `src/lib/playerEvents.ts` is the single, clearly marked bridge; if the payload shape changes, only that file needs updating.

**Remaining open questions**

- The full field list of `PLAYER_EVENT` is not spelled out beyond `currentTime`; the bridge defensively reads `currentTime`/`duration` from the payload (and a nested `data` object) and ignores anything else. Confirm with vidy.st if resume feels imprecise.
- Should library progress store exact seconds for movies at sub-30-second resolution? Currently saves happen on open and every 30 seconds.
- Production cookie behaviour across different registrable domains (API vs client) needs a deliberate deployment choice; same-origin hosting is recommended.

## Troubleshooting

- **`DB_UNAVAILABLE` / auth fails:** MongoDB is not reachable. Start it locally or set `MONGO_URI` to Atlas and restart the server.
- **Home shows "Discovery is unavailable":** `TMDB_API_KEY` is missing or rejected. Add a v3 key to `.env` and restart the API. `/api/health` reports `tmdbConfigured`.
- **Player starts muted / does not autoplay:** keep the `allow` attribute exact. Browsers also require a user gesture on the embedding page before autoplay with sound is permitted.
- **Cross-site login does not persist:** in production cookies are `SameSite=None; Secure`; serve over HTTPS, or host the built client and API on the same origin.
- **Port already in use:** change `PORT` in `.env` and update the Vite proxy in `client/vite.config.ts` (or run with `VITE_API_PORT` if you add it).

## Attribution

This product uses the TMDB API but is not endorsed or certified by TMDB. Metadata and artwork are provided by TMDB. Playback is provided by a third-party player; Watchy does not host, upload or store any files.
