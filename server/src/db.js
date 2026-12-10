import mongoose from 'mongoose';
import { config } from './config.js';

// Atlas needs a longer selection window than a local mongod: the first connect
// also resolves SRV records and completes a TLS handshake.
const SELECTION_TIMEOUT_MS = 15000;
const RETRY_DELAY_MS = 15000;
// Vercel runs many short-lived instances, so each one gets a small pool and no
// background retry loop (the next request triggers a fresh connect instead).
const IS_SERVERLESS = Boolean(process.env.VERCEL);

let retryTimer = null;
let pendingConnect = null;

function connectOptions() {
  return {
    serverSelectionTimeoutMS: SELECTION_TIMEOUT_MS,
    maxPoolSize: IS_SERVERLESS ? 5 : 100,
  };
}

/**
 * Connect once and cache the connection. Calling it again while a connect is in
 * flight returns the same promise instead of opening a second connection.
 */
export function connectDatabase({ retry = !IS_SERVERLESS } = {}) {
  if (mongoose.connection.readyState === 1) return Promise.resolve(true);
  if (pendingConnect) return pendingConnect;

  mongoose.set('strictQuery', true);
  if (retryTimer) {
    clearTimeout(retryTimer);
    retryTimer = null;
  }

  pendingConnect = mongoose
    .connect(config.mongoUri, connectOptions())
    .then(() => {
      console.log('[watchy] MongoDB connected');
      return true;
    })
    .catch((error) => {
      console.error(`[watchy] MongoDB connection failed: ${error.message}`);
      if (retry) {
        console.error(
          `[watchy] Retrying in ${RETRY_DELAY_MS / 1000}s. Check MONGO_URI and that this machine's IP is allowed in Atlas.`
        );
        // Keep serving TMDB/health and reconnect on our own instead of staying DB-less forever.
        retryTimer = setTimeout(() => {
          retryTimer = null;
          void connectDatabase();
        }, RETRY_DELAY_MS);
        retryTimer.unref?.();
      }
      return false;
    })
    .finally(() => {
      pendingConnect = null;
    });

  return pendingConnect;
}

export function databaseReady() {
  return mongoose.connection.readyState === 1;
}

/**
 * Wait for the database for a short while (used by DB-backed routes so a cold
 * start still serves the request). Returns false instead of throwing.
 */
export async function ensureDatabase(timeoutMs = 8000) {
  if (databaseReady()) return true;

  let timer = null;
  const timeout = new Promise((resolve) => {
    timer = setTimeout(() => resolve(false), timeoutMs);
    timer.unref?.();
  });

  try {
    const result = await Promise.race([connectDatabase({ retry: false }), timeout]);
    return result === true && databaseReady();
  } catch {
    return false;
  } finally {
    if (timer) clearTimeout(timer);
  }
}
