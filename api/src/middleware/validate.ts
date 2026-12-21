import type { RequestHandler } from 'express';
import type { ZodTypeAny } from 'zod';

import { AppError } from '../utils/app-error.js';

/** Validate and normalize the request body with a Zod schema. */
export function validate(schema: ZodTypeAny): RequestHandler {
  return (req, _res, next) => {
    const result = schema.safeParse(req.body);

    if (!result.success) {
      next(
        new AppError(
          'Please check the submitted data.',
          400,
          'VALIDATION_ERROR',
          result.error.flatten(),
        ),
      );
      return;
    }

    req.body = result.data;
    next();
  };
}
