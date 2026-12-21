import type { RequestHandler } from 'express';

import type { Role } from '../constants/roles.js';
import { AppError } from '../utils/app-error.js';

/**
 * Role-based authorization. Must always be placed after `authenticate`.
 * Roles are supplied by the server-side session/JWT lookup, never by the client.
 */
export function authorize(...allowedRoles: Role[]): RequestHandler {
  return (req, _res, next) => {
    if (!req.user) {
      next(new AppError('Authentication required.', 401, 'UNAUTHENTICATED'));
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      next(
        new AppError(
          'You do not have permission to perform this action.',
          403,
          'FORBIDDEN',
        ),
      );
      return;
    }

    next();
  };
}
