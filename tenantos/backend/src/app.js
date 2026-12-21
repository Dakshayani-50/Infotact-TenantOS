import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import mongoose from 'mongoose';
import { config } from './config/env.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';
import authRoutes from './routes/authRoutes.js';
import superAdminRoutes from './routes/superAdminRoutes.js';
import { ok } from './utils/response.js';

// Builds the Express app. Kept separate from server.js so it can be tested without opening a port.
export function createApp() {
  const app = express();

  app.disable('x-powered-by');
  app.use(helmet()); // safe default security headers
  app.use(cors({ origin: config.frontendUrl })); // only our React app may call the API from a browser
  app.use(express.json({ limit: '100kb' })); // reject oversized bodies

  // Health check. Other modules (and the Settings page) call this to see if the service is alive.
  const health = (req, res) =>
    ok(res, {
      status: 'ok',
      module: 'module4-super-admin',
      database: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
      time: new Date().toISOString(),
    });
  app.get('/health', health);
  app.get('/api/health', health);

  app.use('/api/auth', authRoutes);
  app.use('/api/super-admin', superAdminRoutes); // every route inside is Super Admin only

  app.use(notFound);
  app.use(errorHandler);
  return app;
}
