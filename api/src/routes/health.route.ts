import { Router } from 'express';

import { sendSuccess } from '../utils/response.js';

export const healthRoutes = Router();

healthRoutes.get('/health', (_req, res) => {
  sendSuccess(
    res,
    {
      status: 'ok',
      uptimeSeconds: Math.floor(process.uptime()),
    },
    { message: 'Feastify API is healthy' },
  );
});
