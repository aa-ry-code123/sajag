import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import helmet from 'helmet';
import { config } from './config';
import { pool } from './db';
import { errorHandler, HttpError } from './http';
import { generalLimiter } from './limits';
import { authRouter } from './routes/auth';
import { playersRouter } from './routes/players';
import { vaultRouter } from './routes/vault';
import { extRouter } from './routes/ext';
import { aiEnabled, aiRouter } from './routes/ai';

const EXT_ORIGIN = /^(chrome|moz|safari-web)-extension:\/\/[a-z0-9-]+$/i;

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  if (config.trustProxy) app.set('trust proxy', config.trustProxy);

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          'default-src': ["'self'"],
          'script-src': ["'self'"],
          'style-src': ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
          'font-src': ["'self'", 'data:', 'https://fonts.gstatic.com'],
          'img-src': ["'self'", 'data:', 'blob:'],
          'media-src': ["'self'", 'data:', 'blob:'],
          'worker-src': ["'self'", 'blob:'],
          'connect-src': ["'self'"],
          'object-src': ["'none'"],
          'frame-ancestors': ["'none'"],
        },
      },
      crossOriginEmbedderPolicy: false,
    }),
  );

  // Extension routes accept extension origins (token auth, no cookies); everything else only the web origin.
  app.use(
    '/api',
    cors<express.Request>((req, cb) => {
      const origin = req.header('origin');
      if (req.path.startsWith('/ext/')) {
        cb(null, { origin: !origin || EXT_ORIGIN.test(origin) || origin === config.webOrigin, credentials: false });
      } else {
        cb(null, { origin: origin === config.webOrigin, credentials: true });
      }
    }),
  );

  app.use(cookieParser());
  app.use('/api', express.json({ limit: '256kb' }), generalLimiter);

  app.get('/api/health', async (_req, res) => {
    let db = false;
    try {
      await pool.query('SELECT 1');
      db = true;
    } catch {
      /* reported below */
    }
    res.status(db ? 200 : 503).json({ ok: db, db, ai: aiEnabled() });
  });

  app.use('/api/auth', authRouter);
  app.use('/api/players', playersRouter);
  app.use('/api/vault', vaultRouter);
  app.use('/api/ext', extRouter);
  app.use('/api/ai', aiRouter);
  app.use('/api', () => {
    throw new HttpError(404, 'Not found', 'not_found');
  });

  // Serve the built web app (single-process production deploy).
  const dist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../web/dist');
  if (fs.existsSync(path.join(dist, 'index.html'))) {
    app.use(express.static(dist, { index: false, maxAge: '1h' }));
    app.get(/^(?!\/api).*/, (_req, res) => res.sendFile(path.join(dist, 'index.html')));
  }

  app.use(errorHandler);
  return app;
}
