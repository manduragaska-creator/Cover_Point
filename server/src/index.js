import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

import { createApp, APP_ID, APP_NAME, APP_VERSION } from './app.js';
import { ensureSeed } from './seed.js';
import { DATA_DIR, DB_MODE, initDb, closeDb } from './db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DEFAULT_PORT = Number(process.env.PORT) || 4000;
const PORT_FILE = path.join(DATA_DIR, 'port.txt');
const RUNTIME_FILE = path.join(DATA_DIR, 'runtime.json');

const LAUNCHER_TOKEN = process.env.ABELLA_LAUNCHER_TOKEN || '';
const HOST = process.env.ABELLA_HOST || '127.0.0.1';

let httpServer = null;
let shuttingDown = false;

function listeningPort() {
  const address = httpServer?.address();
  return address && typeof address === 'object' ? address.port : null;
}

function safeEqual(a, b) {
  const left = Buffer.from(String(a));
  const right = Buffer.from(String(b));
  if (left.length !== right.length) return false;
  try {
    return crypto.timingSafeEqual(left, right);
  } catch {
    return false;
  }
}

const app = createApp({
  getPort: listeningPort,
  extraRoutes(a) {
    /** Launcher-only graceful shutdown. Disabled unless ABELLA_LAUNCHER_TOKEN is set. */
    a.post('/api/system/shutdown', (req, res) => {
      if (!LAUNCHER_TOKEN) return res.status(404).json({ error: 'Endpoint not found' });
      const provided = String(req.get('x-abella-launcher-token') || '');
      if (!safeEqual(provided, LAUNCHER_TOKEN)) {
        return res.status(403).json({ error: 'Forbidden' });
      }
      res.status(202).json({ ok: true });
      setTimeout(() => shutdown('launcher request'), 50);
    });
  },
});

// Serve the production build of the web client when it exists.
const webDist = path.join(__dirname, '..', '..', 'web', 'dist');
if (fs.existsSync(webDist)) {
  app.use(express.static(webDist));
  app.get('*', (_req, res) => res.sendFile(path.join(webDist, 'index.html')));
}

/** Close the HTTP server and the database pool, then exit. Safe to call twice. */
function shutdown(reason, code = 0) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`  [abella] shutting down (${reason})`);

  try {
    fs.rmSync(RUNTIME_FILE, { force: true });
  } catch {
    /* ignore */
  }

  let finished = false;
  const done = async () => {
    if (finished) return;
    finished = true;
    try {
      await closeDb();
    } catch {
      /* ignore */
    }
    process.exit(code);
  };

  if (httpServer) {
    httpServer.close(() => {
      void done();
    });
    setTimeout(() => {
      void done();
    }, 3000).unref?.();
  } else {
    void done();
  }
}

for (const signal of ['SIGINT', 'SIGTERM', 'SIGBREAK']) {
  process.on(signal, () => shutdown(signal));
}

function startServer(port, attemptsLeft = 10) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const server = app.listen(port, HOST, () => {
    httpServer = server;
    const resolved = server.address().port;

    fs.writeFileSync(PORT_FILE, String(resolved), 'utf8');
    fs.writeFileSync(
      RUNTIME_FILE,
      JSON.stringify(
        {
          app: APP_ID,
          name: APP_NAME,
          version: APP_VERSION,
          pid: process.pid,
          host: HOST,
          port: resolved,
          startedAt: new Date().toISOString(),
        },
        null,
        2
      ),
      'utf8'
    );

    console.log(`\n  Abella API  ->  http://${HOST}:${resolved} (${DB_MODE})\n`);
    if (resolved !== DEFAULT_PORT) {
      console.log(`  (port ${DEFAULT_PORT} was busy, running on ${resolved} instead)\n`);
    }
  });

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE' && attemptsLeft > 0) {
      console.warn(`  [abella] port ${port} is busy, trying ${port + 1}...`);
      startServer(port + 1, attemptsLeft - 1);
      return;
    }
    if (err.code === 'EADDRINUSE') {
      console.error(`\n  Could not find a free port (tried ${port} to ${port + 10}).\n`);
    } else {
      console.error('[abella] server error', err);
    }
    process.exit(1);
  });
}

async function boot() {
  await initDb();
  await ensureSeed();
  startServer(DEFAULT_PORT);
}

boot().catch((err) => {
  console.error('[abella] failed to initialize database:', err?.message || err);
  process.exit(1);
});
