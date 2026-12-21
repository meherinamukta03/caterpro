import { Router } from 'express';

import { sendSuccess } from '../utils/response.js';

export const healthRoutes = Router();

// Root health check required by the platform startup contract.
healthRoutes.get('/', (_req, res) => {
  res.status(200).json({
    success: true,
    message: 'Feastify Backend Server is Running',
  });
});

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
