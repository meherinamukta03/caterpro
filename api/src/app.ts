import cors from 'cors';
import express, { type Express } from 'express';

import { env } from './config/env.js';
import { healthRoutes } from './routes/health.route.js';
import { routes } from './routes/index.js';

export function createApp(): Express {
  const app = express();

  app.use(cors({ origin: env.clientUrl, credentials: true }));
  app.use(express.json());

  app.use(healthRoutes);
  app.use('/api', routes);

  return app;
}
