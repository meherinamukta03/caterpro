import type { Response } from 'express';

import type { ErrorEnvelope, SuccessEnvelope } from '../types/index.js';

interface SuccessOptions<T> {
  message?: string;
  meta?: SuccessEnvelope<T>['meta'];
  status?: number;
}

export function sendSuccess<T>(
  res: Response,
  data: T,
  options: SuccessOptions<T> = {},
): Response {
  const body: SuccessEnvelope<T> = {
    success: true,
    message: options.message ?? 'OK',
    data,
  };

  if (options.meta) body.meta = options.meta;

  return res.status(options.status ?? 200).json(body);
}

interface ErrorOptions {
  status?: number;
  code?: string;
  details?: unknown;
  requestId?: string;
}

export function sendError(res: Response, message: string, options: ErrorOptions = {}): Response {
  const body: ErrorEnvelope = {
    success: false,
    error: {
      code: options.code ?? 'INTERNAL_ERROR',
      message,
    },
  };

  if (options.details !== undefined) body.error.details = options.details;
  if (options.requestId) body.requestId = options.requestId;

  return res.status(options.status ?? 500).json(body);
}
