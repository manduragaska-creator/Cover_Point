import express from 'express';
import cors from 'cors';
import cookieParser from 'cookie-parser';

import { attachUser } from './auth.js';
import authRoutes from './routes/auth.js';
import workspaceRoutes from './routes/workspaces.js';
import boardRoutes from './routes/boards.js';
import itemRoutes, { groupRouter, columnRouter } from './routes/items.js';
import automationRoutes from './routes/automations.js';
import bookingRoutes from './routes/booking.js';
import miscRoutes from './routes/misc.js';
import { DB_MODE, get } from './db.js';
import { asyncHandler } from './util.js';

export const APP_ID = 'insurance-appointment-management-system';
export const APP_NAME = 'Insurance Appointment Management System';
export const APP_VERSION = '1.0.0';

export function createApp({ getPort = () => null, extraRoutes = null } = {}) {
  const app = express();
  app.set('trust proxy', 1);
  app.use(cors({ origin: true, credentials: true }));
  app.use(express.json({ limit: '5mb' }));
  app.use(cookieParser());

  // Normalize Netlify Functions prefix (`/.netlify/functions/api/...` -> `/api/...`).
  app.use((req, _res, next) => {
    if (req.url.startsWith('/.netlify/functions/api')) {
      const rest = req.url.slice('/.netlify/functions/api'.length);
      req.url = '/api' + (rest.startsWith('/') || rest.startsWith('?') || rest === '' ? rest : '/' + rest);
    }
    next();
  });

  app.use(attachUser);

  app.get(
    '/api/health',
    asyncHandler(async (_req, res) => {
      let dbReady = false;
      try {
        await get('SELECT 1 AS ok');
        dbReady = true;
      } catch {
        /* reported below */
      }
      res.json({
        ok: true,
        app: APP_ID,
        name: APP_NAME,
        version: APP_VERSION,
        pid: process.pid,
        port: getPort(),
        dbReady,
        database: DB_MODE,
        ts: Date.now(),
      });
    })
  );

  if (typeof extraRoutes === 'function') {
    extraRoutes(app);
  }

  app.use('/api/auth', authRoutes);
  app.use('/api/workspaces', workspaceRoutes);
  app.use('/api/boards', boardRoutes);
  app.use('/api/items', itemRoutes);
  app.use('/api/groups', groupRouter);
  app.use('/api/columns', columnRouter);
  app.use('/api', automationRoutes);
  app.use('/api', bookingRoutes);
  app.use('/api', miscRoutes);

  app.use('/api', (_req, res) => res.status(404).json({ error: 'Endpoint not found' }));

  app.use((err, _req, res, _next) => {
    console.error('[abella]', err);
    res.status(500).json({ error: err?.message || 'Internal server error' });
  });

  return app;
}
