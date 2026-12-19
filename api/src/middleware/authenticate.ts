import type { RequestHandler } from 'express';

// Shared authentication middleware. Wiring and verification are intentionally deferred.
export const authenticate: RequestHandler = (_req, _res, next) => {
  next(new Error('AUTHENTICATION_NOT_IMPLEMENTED'));
};
