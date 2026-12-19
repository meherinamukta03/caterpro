import type { RequestHandler } from 'express';

// Shared validation middleware. Schema execution is intentionally deferred.
export function validate(_schema: unknown): RequestHandler {
  return (_req, _res, next) => {
    next(new Error('VALIDATION_NOT_IMPLEMENTED'));
  };
}
