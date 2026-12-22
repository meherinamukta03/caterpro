import cors from 'cors';
import express, { type Express } from 'express';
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

  app.use(cors({ origin: env.clientOrigins, credentials: true }));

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
