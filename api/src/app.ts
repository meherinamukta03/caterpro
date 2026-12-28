import cors from 'cors';
import express, { type Express, type Request, type Response } from 'express';
import { toNodeHandler } from 'better-auth/node';

import { getAuth } from './config/auth.js';
import { connectDatabase } from './config/db.js';
import { env } from './config/env.js';
import { errorHandler } from './middleware/errorHandler.js';
import { notFound } from './middleware/notFound.js';
import { healthRoutes } from './routes/health.route.js';
import { routes } from './routes/index.js';

export async function createApp(): Promise<Express> {
  // One Atlas connection is opened and shared by Better Auth and all modules.
  await connectDatabase();

  const auth = getAuth();
  const app = express();

  app.set('trust proxy', 1);
  const corsOptions: cors.CorsOptions = {
    origin: (origin, callback) => {
      if (!origin || env.clientOrigins.includes(origin)) {
        callback(null, true);
        return;
      }
      callback(null, false);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  };
  app.use(cors(corsOptions));
  app.options('*', cors(corsOptions));

  // Ensure MongoDB stays connected across warm serverless invocations.
  app.use(async (_req, _res, next) => {
    try {
      await connectDatabase();
      next();
    } catch (error) {
      next(error);
    }
  });

  // Better Auth must see the raw request, so it is mounted before express.json.
  // This is the single source of truth for sign-up, sign-in, OAuth and sessions.
  app.all('/api/auth/*', toNodeHandler(auth.handler));

  // Stripe requires the untouched request body to verify webhook signatures.
  app.use('/api/payments/webhook', express.raw({ type: 'application/json', limit: '1mb' }));

  app.use(express.json());

  app.use(healthRoutes);
  app.use('/api', routes);

  app.use(notFound);
  app.use(errorHandler);

  return app;
}

let appPromise: Promise<Express> | undefined;

/**
 * Default serverless handler for Vercel (supports both `src/app.ts` detection
 * and `api/index.ts` re-export). Lazily initializes Express + MongoDB once per
 * warm instance and resets the cached promise if initialization fails.
 */
export default async function handler(req: Request, res: Response): Promise<void> {
  try {
    appPromise ??= createApp();
    const app = await appPromise;
    app(req, res);
  } catch (error) {
    appPromise = undefined;
    console.error('Vercel API initialization failed:', error);
    if (!res.headersSent) {
      res.status(500).json({
        success: false,
        error: {
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Internal Server Error',
        },
      });
    }
  }
}
