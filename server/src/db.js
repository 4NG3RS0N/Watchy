import mongoose from 'mongoose';
import { config } from './config.js';

// Atlas needs a longer selection window than a local mongod: the first connect
// also resolves SRV records and completes a TLS handshake.
const SELECTION_TIMEOUT_MS = 15000;
const RETRY_DELAY_MS = 15000;

let retryTimer = null;

export async function connectDatabase() {
  mongoose.set('strictQuery', true);
  if (retryTimer) {
    clearTimeout(retryTimer);
    retryTimer = null;
  }
  try {
    await mongoose.connect(config.mongoUri, { serverSelectionTimeoutMS: SELECTION_TIMEOUT_MS });
    console.log('[watchy] MongoDB connected');
    mongoose.connection.on('disconnected', () => {
      console.warn('[watchy] MongoDB disconnected - the driver will retry automatically.');
    });
  } catch (error) {
    console.error(`[watchy] MongoDB connection failed: ${error.message}`);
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
}

export function databaseReady() {
  return mongoose.connection.readyState === 1;
}
