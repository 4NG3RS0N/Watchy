import { app } from './app.js';
import { config } from './config.js';
import { connectDatabase } from './db.js';

const host = process.env.HOST || '127.0.0.1';

await connectDatabase();

const server = app.listen(config.port, host, () => {
  console.log(`[watchy] API listening on http://${host}:${config.port}`);
  if (!config.tmdbApiKey) console.warn('[watchy] Add TMDB_API_KEY to .env to enable discovery content.');
});

function shutdown(signal) {
  console.log(`[watchy] ${signal} received, closing server.`);
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(1), 5000).unref();
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
