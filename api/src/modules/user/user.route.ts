import { Router } from 'express';
import { z } from 'zod';

import { getAuth } from '../../config/auth.js';
import { authenticate } from '../../middleware/authenticate.js';
import { authorize } from '../../middleware/authorize.js';
import { validate } from '../../middleware/validate.js';
import { AppError } from '../../utils/app-error.js';
import { asyncHandler } from '../../utils/async-handler.js';
import { sendSuccess } from '../../utils/response.js';

export const userRoutes = Router();

interface UserRecord {
  id: string;
  name: string;
  email: string;
  role: string;
}

/** Authenticated principal for the current request (cookie or JWT). */
userRoutes.get('/me', authenticate, (req, res) => {
  if (!req.user) {
    throw new AppError('Authentication required.', 401, 'UNAUTHENTICATED');
  }

  sendSuccess(
    res,
    {
      id: req.user.id,
      email: req.user.email ?? null,
      role: req.user.role,
      sessionId: req.user.sessionId ?? null,
    },
    { message: 'Authenticated' },
  );
});

const changeRoleSchema = z.object({
  role: z.enum(['CUSTOMER', 'MANAGER', 'ADMIN']),
});

/**
 * Admin-only role assignment. This is how a Catering Manager is authorized;
 * public registration can only ever create a CUSTOMER.
 */
userRoutes.patch(
  '/:id/role',
  authenticate,
  authorize('ADMIN'),
  validate(changeRoleSchema),
  asyncHandler(async (req, res) => {
    const userId = req.params.id;

    if (!userId) {
      throw new AppError('User id is required.', 400, 'VALIDATION_ERROR');
    }

    if (userId === req.user?.id) {
      throw new AppError('You cannot change your own role.', 403, 'SELF_ROLE_CHANGE_FORBIDDEN');
    }

    const ctx = await getAuth().$context;
    const existing = await ctx.adapter.findOne<UserRecord>({
      model: 'user',
      where: [{ field: 'id', value: userId }],
    });

    if (!existing) {
      throw new AppError('User not found.', 404, 'NOT_FOUND');
    }

    await ctx.adapter.update<UserRecord>({
      model: 'user',
      where: [{ field: 'id', value: userId }],
      update: { role: req.body.role as UserRecord['role'] },
    });

    sendSuccess(
      res,
      {
        id: existing.id,
        email: existing.email,
        name: existing.name,
        role: req.body.role as UserRecord['role'],
      },
      { message: 'User role updated' },
    );
  }),
);
