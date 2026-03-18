import express from 'express';
import cors from 'cors';
import { createServer } from 'http';
import { config } from './config.js';
import { initDb, saveDb } from './db/index.js';
import { initWebSocket } from './ws/index.js';
import { errorHandler } from './middleware/errorHandler.js';
import { conflictsRouter } from './routes/conflicts.js';
import { aircraftRouter } from './routes/aircraft.js';
import { satellitesRouter } from './routes/satellites.js';
import { newsRouter } from './routes/news.js';
import { eventsRouter } from './routes/events.js';
import { healthRouter } from './routes/health.js';
import { firesRouter } from './routes/fires.js';
import { basesRouter } from './routes/bases.js';
import { photosRouter } from './routes/photos.js';
import { shipsRouter } from './routes/ships.js';
import { startAllServices } from './services/scheduler.js';

async function main() {
  // Initialize database first
  await initDb();
  console.log('[DB] Database initialized');

  const app = express();
  const server = createServer(app);

  // Middleware
  app.use(cors());
  app.use(express.json());

  // Routes
  app.use('/api/v1/health', healthRouter);
  app.use('/api/v1/conflicts', conflictsRouter);
  app.use('/api/v1/aircraft', aircraftRouter);
  app.use('/api/v1/satellites', satellitesRouter);
  app.use('/api/v1/news', newsRouter);
  app.use('/api/v1/events', eventsRouter);
  app.use('/api/v1/fires', firesRouter);
  app.use('/api/v1/bases', basesRouter);
  app.use('/api/v1/photos', photosRouter);
  app.use('/api/v1/ships', shipsRouter);

  // Error handler
  app.use(errorHandler);

  // WebSocket
  initWebSocket(server);

  // Start server
  server.listen(config.port, () => {
    console.log(`[Server] OSINT Dashboard API running on port ${config.port}`);
    console.log(`[Server] WebSocket available at ws://localhost:${config.port}/ws`);

    // Start background data fetching services
    startAllServices();
  });

  // Graceful shutdown
  process.on('SIGINT', () => {
    console.log('\n[Server] Shutting down...');
    saveDb();
    server.close();
    process.exit(0);
  });
}

main().catch((err) => {
  console.error('[Server] Fatal error:', err);
  process.exit(1);
});
