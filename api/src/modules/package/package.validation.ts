import { z } from 'zod';

const menuItemSchema = z.object({
  name: z.string().trim().min(1).max(120),
  // Blank image URLs from the package form are treated as "no image".
  imageUrl: z
    .union([z.string().url(), z.literal(''), z.null()])
    .optional()
    .transform((value) => (value ? value : null)),
  description: z.string().trim().max(500).optional(),
  foodCategory: z.enum(['Main Course', 'Appetizer', 'Dessert', 'Beverage']).default('Main Course'),
});

const packageFieldsSchema = z.object({
  categoryId: z.string().min(1),
  name: z.string().min(2).max(120),
  summary: z.string().min(10).max(300),
  description: z.string().optional(),
  images: z.array(z.object({ url: z.string().url(), alt: z.string().max(200).optional(), isPrimary: z.boolean().default(false) })).max(10).default([]),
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

export const createPackageSchema = packageFieldsSchema.refine((value) => value.capacity.minGuests <= value.capacity.maxGuests, {
  message: 'Minimum guests cannot exceed maximum guests.',
  path: ['capacity', 'maxGuests'],
});

export const updatePackageSchema = packageFieldsSchema.partial().refine((value) =>
  value.capacity === undefined || value.capacity.minGuests <= value.capacity.maxGuests, {
    message: 'Minimum guests cannot exceed maximum guests.',
    path: ['capacity', 'maxGuests'],
  });

const optionalText = z
  .string()
  .trim()
  .max(120)
  .optional()
  .transform((value) => (value ? value : undefined));

const optionalNumber = z.preprocess(
  (value) => (value === '' ? undefined : value),
  z.coerce.number().finite().nonnegative().optional(),
);

const optionalPositiveInteger = z.preprocess(
  (value) => (value === '' ? undefined : value),
  z.coerce.number().int().positive().optional(),
);

export const packageQuerySchema = z
  .object({
    search: optionalText,
    category: optionalText,
    minPrice: optionalNumber,
    maxPrice: optionalNumber,
    guestCount: optionalPositiveInteger,
    featured: z
      .enum(['true', 'false'])
      .transform((value) => value === 'true')
      .optional(),
    sort: z.enum(['newest', 'price_asc', 'price_desc', 'name_asc']).default('newest'),
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(50).default(9),
  })
  .refine((value) => value.minPrice === undefined || value.maxPrice === undefined || value.minPrice <= value.maxPrice, {
    message: 'minPrice cannot be greater than maxPrice',
    path: ['minPrice'],
  });

export type CreatePackageInput = z.infer<typeof createPackageSchema>;
export type UpdatePackageInput = z.infer<typeof updatePackageSchema>;
export type PackageQueryInput = z.infer<typeof packageQuerySchema>;
