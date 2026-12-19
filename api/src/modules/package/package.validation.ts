import { z } from 'zod';

const menuItemSchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
});

export const createPackageSchema = z.object({
  categoryId: z.string().min(1),
  name: z.string().min(2).max(120),
  summary: z.string().min(10).max(300),
  description: z.string().optional(),
  basePriceMinor: z.number().int().nonnegative(),
  currency: z.string().length(3),
  pricing: z.object({
    type: z.enum(['FIXED', 'PER_PERSON']),
    minGuests: z.number().int().nonnegative().optional(),
    maxGuests: z.number().int().positive().optional(),
    extraGuestPriceMinor: z.number().int().nonnegative().optional(),
  }),
  capacity: z.object({
    minGuests: z.number().int().positive(),
    maxGuests: z.number().int().positive(),
  }),
  menus: z
    .array(
      z.object({
        title: z.string().min(1),
        items: z.array(menuItemSchema).default([]),
      }),
    )
    .default([]),
  inclusions: z.array(z.string()).default([]),
  exclusions: z.array(z.string()).default([]),
  leadTimeHours: z.number().int().nonnegative(),
  durationHours: z.number().int().positive().optional(),
  serviceAreas: z.array(z.string()).default([]),
  tags: z.array(z.string()).default([]),
});

export const updatePackageSchema = createPackageSchema.partial();

export const packageFilterSchema = z.object({
  q: z.string().optional(),
  categoryId: z.string().optional(),
  minPriceMinor: z.coerce.number().int().nonnegative().optional(),
  maxPriceMinor: z.coerce.number().int().nonnegative().optional(),
  sort: z.enum(['newest', 'price_asc', 'price_desc', 'rating']).optional(),
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
});

export type CreatePackageInput = z.infer<typeof createPackageSchema>;
export type UpdatePackageInput = z.infer<typeof updatePackageSchema>;
export type PackageFilterInput = z.infer<typeof packageFilterSchema>;
