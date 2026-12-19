import type { RequestHandler } from 'express';

// Shared authorization middleware. Permission rules are intentionally deferred.
export function authorize(..._permissions: string[]): RequestHandler {
  return (_req, _res, next) => {
    next(new Error('AUTHORIZATION_NOT_IMPLEMENTED'));
  };
}
