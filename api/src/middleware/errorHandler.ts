import type { ErrorRequestHandler } from 'express';

import { sendError } from '../utils/response.js';

interface AppError extends Error {
  status?: number;
  code?: string;
  details?: unknown;
}

export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  const error = err as AppError;
  const status = error.status ?? 500;

  if (status >= 500) {
    console.error(`[API Error] ${req.method} ${req.originalUrl} (${status})`, {
      requestId: req.requestId,
      name: error?.name,
      code: error?.code,
      message: error?.message,
      stack: error?.stack,
    });
  }

  sendError(res, status >= 500 ? 'Internal server error' : error.message, {
    status,
    code: error.code ?? (status >= 500 ? 'INTERNAL_ERROR' : 'REQUEST_ERROR'),
    details: error.details,
    requestId: req.requestId,
  });
};
