import { z } from 'zod';

export const updateProfileSchema = z.object({
  name: z.string().min(2).max(80).optional(),
  phone: z.string().min(8).max(20).optional(),
  avatarUrl: z.string().url().optional(),
});

export const adminUpdateUserSchema = updateProfileSchema.extend({
  status: z.enum(['ACTIVE', 'SUSPENDED']).optional(),
});

export const changeRoleSchema = z.object({
  role: z.enum(['CUSTOMER', 'MANAGER', 'ADMIN']),
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type AdminUpdateUserInput = z.infer<typeof adminUpdateUserSchema>;
export type ChangeRoleInput = z.infer<typeof changeRoleSchema>;
