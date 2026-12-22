import { Router, raw } from 'express';
import { GridFSBucket, ObjectId } from 'mongodb';
import { z } from 'zod';

import { getAuth } from '../../config/auth.js';
import { env } from '../../config/env.js';
import { getDatabase } from '../../config/db.js';
import { authenticate } from '../../middleware/authenticate.js';
import { authorize } from '../../middleware/authorize.js';
import { validate } from '../../middleware/validate.js';
import { AppError } from '../../utils/app-error.js';
import { asyncHandler } from '../../utils/async-handler.js';
import { sendSuccess } from '../../utils/response.js';

export const userRoutes = Router();

const MAX_PROFILE_IMAGE_BYTES = 5 * 1024 * 1024;
const PROFILE_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif']);
const profileImages = () => new GridFSBucket(getDatabase(), { bucketName: 'profileImages' });

function validateImageBytes(buffer: Buffer, contentType: string): boolean {
  if (contentType === 'image/jpeg') return buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  if (contentType === 'image/png') return buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]));
  if (contentType === 'image/webp') return buffer.length >= 12 && buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP';
  if (contentType === 'image/avif') return buffer.length >= 12 && buffer.toString('ascii', 4, 8) === 'ftyp' && /^(avif|avis)/.test(buffer.toString('ascii', 8, 12));
  return false;
}

function managedProfileImageId(image: string | null | undefined): ObjectId | null {
  if (!image) return null;
  try {
    const url = new URL(image);
    const apiOrigin = new URL(env.betterAuthUrl).origin;
    const prefix = '/api/users/profile-images/';
    const id = url.pathname.startsWith(prefix) ? url.pathname.slice(prefix.length) : '';
    return url.origin === apiOrigin && ObjectId.isValid(id) ? new ObjectId(id) : null;
  } catch { return null; }
}

async function removeOwnedImage(id: ObjectId | null, userId: string) {
  if (!id) return;
  const bucket = profileImages();
  const file = await getDatabase().collection('profileImages.files').findOne({ _id: id, 'metadata.userId': userId });
  if (file) await bucket.delete(id);
}

function uploadBuffer(bucket: GridFSBucket, buffer: Buffer, contentType: string, userId: string): Promise<ObjectId> {
  return new Promise((resolve, reject) => {
    const stream = bucket.openUploadStream(`profile-${userId}`, {
      metadata: { userId, contentType },
    });
    stream.once('finish', () => resolve(stream.id as ObjectId));
    stream.once('error', reject);
    stream.end(buffer);
  });
}

userRoutes.put(
  '/me/profile-image',
  authenticate,
  raw({ type: [...PROFILE_IMAGE_TYPES], limit: MAX_PROFILE_IMAGE_BYTES }),
  asyncHandler(async (req, res) => {
    const contentType = req.get('content-type')?.split(';')[0]?.trim().toLowerCase() ?? '';
    const buffer = req.body;
    if (!PROFILE_IMAGE_TYPES.has(contentType) || !Buffer.isBuffer(buffer) || buffer.length === 0 || buffer.length > MAX_PROFILE_IMAGE_BYTES || !validateImageBytes(buffer, contentType)) {
      throw new AppError('Upload a valid JPEG, PNG, WebP, or AVIF image up to 5 MB.', 400, 'INVALID_PROFILE_IMAGE');
    }
    const ctx = await getAuth().$context;
    const user = await ctx.adapter.findOne<UserRecord>({ model: 'user', where: [{ field: 'id', value: req.user!.id }] });
    if (!user) throw new AppError('User not found.', 404, 'NOT_FOUND');

    const bucket = profileImages();
    const id = await uploadBuffer(bucket, buffer, contentType, req.user!.id);
    const image = `${env.betterAuthUrl.replace(/\/$/, '')}/api/users/profile-images/${id.toHexString()}`;
    try {
      await ctx.adapter.update({ model: 'user', where: [{ field: 'id', value: req.user!.id }], update: { image } });
    } catch (error) {
      await bucket.delete(id).catch(() => undefined);
      throw error;
    }
    await removeOwnedImage(managedProfileImageId(user.image), req.user!.id).catch((error: unknown) => {
      console.warn('[profile-image] Previous image cleanup failed after successful replacement.', error instanceof Error ? error.message : 'unknown error');
    });
    sendSuccess(res, { image }, { message: 'Profile image updated' });
  }),
);

userRoutes.get('/profile-images/:id', asyncHandler(async (req, res) => {
  const id = req.params.id ?? '';
  if (!ObjectId.isValid(id)) throw new AppError('Profile image not found.', 404, 'NOT_FOUND');
  const objectId = new ObjectId(id);
  const file = await getDatabase().collection('profileImages.files').findOne({ _id: objectId });
  const contentType = String(file?.metadata?.contentType ?? '');
  if (!file || !PROFILE_IMAGE_TYPES.has(contentType)) throw new AppError('Profile image not found.', 404, 'NOT_FOUND');
  res.setHeader('Content-Type', contentType);
  res.setHeader('Content-Length', String(file.length));
  res.setHeader('Cache-Control', 'public, max-age=3600, immutable');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  const stream = profileImages().openDownloadStream(objectId);
  stream.on('error', () => { if (!res.headersSent) res.status(404).end(); else res.destroy(); });
  stream.pipe(res);
}));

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
