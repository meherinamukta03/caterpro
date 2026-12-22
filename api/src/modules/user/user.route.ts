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
  image?: string | null;
  phone?: string | null;
  address?: string | null;
  businessName?: string | null;
  businessDescription?: string | null;
  businessPhone?: string | null;
  businessAddress?: string | null;
  businessImage?: string | null;
  emailVerified?: boolean;
  createdAt?: Date | string;
}

const profileUpdateSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  image: z.union([z.string().url().max(2048), z.literal(''), z.null()]).optional(),
  phone: z.string().trim().max(30).nullable().optional(),
  address: z.string().trim().max(300).nullable().optional(),
  businessName: z.string().trim().max(120).nullable().optional(),
  businessDescription: z.string().trim().max(2000).nullable().optional(),
  businessPhone: z.string().trim().max(30).nullable().optional(),
  businessAddress: z.string().trim().max(300).nullable().optional(),
  businessImage: z.union([z.string().url().max(2048), z.literal(''), z.null()]).optional(),
}).refine((value) => Object.keys(value).length > 0, 'Provide at least one profile field.');

const managerFields = [
  'businessName',
  'businessDescription',
  'businessPhone',
  'businessAddress',
  'businessImage',
] as const;

function profileResponse(user: UserRecord) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    image: user.image ?? null,
    phone: user.phone ?? '',
    address: user.address ?? '',
    emailVerified: user.emailVerified ?? false,
    createdAt: user.createdAt ?? null,
    ...(user.role === 'MANAGER'
      ? {
          businessName: user.businessName ?? '',
          businessDescription: user.businessDescription ?? '',
          businessPhone: user.businessPhone ?? '',
          businessAddress: user.businessAddress ?? '',
          businessImage: user.businessImage ?? null,
        }
      : {}),
  };
}

userRoutes.get(
  '/me/profile',
  authenticate,
  asyncHandler(async (req, res) => {
    const ctx = await getAuth().$context;
    const user = await ctx.adapter.findOne<UserRecord>({
      model: 'user',
      where: [{ field: 'id', value: req.user!.id }],
    });

    if (!user) throw new AppError('User not found.', 404, 'NOT_FOUND');
    sendSuccess(res, profileResponse(user), { message: 'Profile loaded' });
  }),
);

userRoutes.patch(
  '/me/profile',
  authenticate,
  validate(profileUpdateSchema),
  asyncHandler(async (req, res) => {
    const ctx = await getAuth().$context;
    const user = await ctx.adapter.findOne<UserRecord>({
      model: 'user',
      where: [{ field: 'id', value: req.user!.id }],
    });

    if (!user) throw new AppError('User not found.', 404, 'NOT_FOUND');

    const input = req.body as z.infer<typeof profileUpdateSchema>;
    const hasManagerFields = managerFields.some((field) => input[field] !== undefined);
    if (hasManagerFields && user.role !== 'MANAGER') {
      throw new AppError('Business profile fields are only available to catering managers.', 403, 'FORBIDDEN');
    }

    const update: Record<string, unknown> = {};
    for (const field of ['name', 'phone', 'address', ...managerFields] as const) {
      if (input[field] !== undefined) update[field] = input[field];
    }
    if (input.image !== undefined) update.image = input.image || null;
    if (input.businessImage !== undefined) update.businessImage = input.businessImage || null;

    await ctx.adapter.update({
      model: 'user',
      where: [{ field: 'id', value: req.user!.id }],
      update,
    });

    const updated = await ctx.adapter.findOne<UserRecord>({
      model: 'user',
      where: [{ field: 'id', value: req.user!.id }],
    });
    if (!updated) throw new AppError('Unable to load the updated profile.', 500, 'PROFILE_UPDATE_FAILED');

    sendSuccess(res, profileResponse(updated), { message: 'Profile updated' });
  }),
);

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
