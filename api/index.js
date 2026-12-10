import app from '../server/src/app.js';
import { connectDatabase } from '../server/src/db.js';

// Vercel keeps a warm function instance, and that instance keeps one cached
// Mongoose connection for every request it handles. Start the handshake here but
// do not await it: /api/health must answer even when MongoDB is unreachable.
// DB-backed routes call ensureDatabase() through requireDatabase and return
// DB_UNAVAILABLE if the connection is not ready.
void connectDatabase({ retry: false });

// Never call app.listen() here: Vercel provides the HTTP server.
export default app;
