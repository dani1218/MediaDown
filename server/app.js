import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import fs from 'node:fs';
import path from 'node:path';
import { config } from './config/index.js';
import { downloadRoutes } from './routes/downloadRoutes.js';
import { listPlatforms } from './controllers/downloadController.js';
import { generalLimiter } from './middleware/rateLimiter.js';
import { requestId } from './middleware/requestId.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { asyncHandler } from './utils/asyncHandler.js';
import { AppError } from './utils/errors.js';

export function createApp() {
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', config.trustProxy);
  app.use(requestId);

  app.use(
    helmet({
      contentSecurityPolicy: {
        useDefaults: true,
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          styleSrcAttr: ["'unsafe-inline'"],
          fontSrc: ["'self'", 'data:'],
          imgSrc: ["'self'", 'data:', 'blob:'],
          connectSrc: ["'self'"],
          mediaSrc: ["'self'", 'blob:'],
          objectSrc: ["'none'"],
          frameAncestors: ["'none'"],
          baseUri: ["'self'"],
          formAction: ["'self'"],
        },
      },
      crossOriginEmbedderPolicy: false,
      referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    }),
  );

  app.use(compression());
  app.use(express.json({ limit: '16kb', type: 'application/json' }));

  const corsMiddleware = cors({
    origin(origin, callback) {
      if (!origin || config.corsOrigins.includes(origin)) {
        callback(null, true);
        return;
      }
      callback(new AppError(403, 'CORS_NOT_ALLOWED', 'This origin is not allowed to access the API.'));
    },
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Accept'],
    maxAge: 86_400,
  });

  // Same-origin browser requests do not need CORS and must keep working even
  // when CORS_ORIGINS has not been customized for the deployment domain.
  app.use((req, res, next) => {
    const origin = req.headers.origin;
    if (origin && req.headers.host) {
      try {
        if (new URL(origin).host === req.headers.host) {
          next();
          return;
        }
      } catch {
        // Fall through to the CORS policy.
      }
    }
    corsMiddleware(req, res, next);
  });

  app.get('/api/health', generalLimiter, (req, res) => {
    res.json({
      success: true,
      status: 'ok',
      service: 'mediadown',
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/platforms', generalLimiter, asyncHandler(listPlatforms));
  app.use('/api/download', generalLimiter, downloadRoutes);

  app.use('/api', notFoundHandler);

  if (config.isProduction && fs.existsSync(path.join(config.distDir, 'index.html'))) {
    const assetsDirectory = path.join(config.distDir, 'assets') + path.sep;
    app.use(
      express.static(config.distDir, {
        index: false,
        setHeaders(res, filePath) {
          if (filePath.startsWith(assetsDirectory)) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          } else {
            res.setHeader('Cache-Control', 'no-cache');
          }
        },
      }),
    );
    app.get('*', (req, res) => {
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(path.join(config.distDir, 'index.html'));
    });
  } else {
    app.use(notFoundHandler);
  }

  app.use(errorHandler);

  return app;
}
