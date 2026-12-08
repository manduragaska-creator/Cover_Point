import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT_FILE = path.resolve(__dirname, '../server/data/port.txt');

/**
 * The API writes the port it actually bound to server/data/port.txt.
 * If that file is missing (or the API hasn't started yet) we fall back to 4000.
 */
function apiPort(): number {
  try {
    const raw = fs.readFileSync(PORT_FILE, 'utf8').trim();
    const port = Number(raw);
    return Number.isFinite(port) && port > 0 ? port : 4000;
  } catch {
    return 4000;
  }
}

/** Proxies /api to the Abella API, resolving the target port on every request. */
function abellaApiProxy(): Plugin {
  return {
    name: 'abella-api-proxy',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (!req.url || !req.url.startsWith('/api')) return next();

        const port = apiPort();
        const proxyReq = http.request(
          {
            hostname: '127.0.0.1',
            port,
            path: req.url,
            method: req.method,
            headers: { ...req.headers, host: `localhost:${port}` },
          },
          (proxyRes) => {
            res.writeHead(proxyRes.statusCode || 502, proxyRes.headers);
            proxyRes.pipe(res);
          }
        );

        proxyReq.on('error', () => {
          if (!res.headersSent) {
            res.writeHead(502, { 'Content-Type': 'application/json' });
          }
          res.end(
            JSON.stringify({
              error: `Abella API is not reachable on port ${port}. Is the server running?`,
            })
          );
        });

        req.pipe(proxyReq);
      });
    },
  };
}

export default defineConfig({
  plugins: [react(), abellaApiProxy()],
  server: {
    port: 5173,
    strictPort: false,
  },
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
});
