import { z } from 'zod';

export const createBookingSchema = z.object({
  packageId: z.string().regex(/^[a-f\d]{24}$/i),
  event: z.object({
    name: z.string().trim().min(2).max(120),
    type: z.enum(['WEDDING', 'CORPORATE', 'BIRTHDAY', 'ANNIVERSARY', 'ENGAGEMENT', 'FAMILY_GATHERING', 'OTHER']),
    date: z.string().min(10).max(40),
    startTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
    endTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).optional(),
    venue: z.string().trim().min(3).max(300),
    guestCount: z.number().int().positive().max(10000),
    notes: z.string().max(2000).optional(),
  }),
  contact: z.object({
    name: z.string().trim().min(2).max(80),
    email: z.string().email(),
    phone: z.string().trim().min(8).max(30),
  }),
});

export const updateBookingSchema = createBookingSchema.partial();

export const changeStatusSchema = z.object({
  status: z.enum(['CONFIRMED', 'PREPARATION', 'IN_PROGRESS', 'COMPLETED', 'REJECTED', 'CANCELLED']),
  note: z.string().optional(),
});

export const cancelBookingSchema = z.object({
  reason: z.string().trim().max(500).optional(),
});

export const rescheduleSchema = z.object({
  date: z.string(),
  startTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).optional(),
});

export type CreateBookingInput = z.infer<typeof createBookingSchema>;
export type UpdateBookingInput = z.infer<typeof updateBookingSchema>;
export type ChangeStatusInput = z.infer<typeof changeStatusSchema>;
export type CancelBookingInput = z.infer<typeof cancelBookingSchema>;
export type RescheduleInput = z.infer<typeof rescheduleSchema>;
