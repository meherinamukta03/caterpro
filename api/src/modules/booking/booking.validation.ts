import { z } from 'zod';

export const createBookingSchema = z.object({
  packageId: z.string().min(1),
  event: z.object({
    name: z.string().min(2),
    type: z.enum(['WEDDING', 'CORPORATE', 'BIRTHDAY', 'OTHER']),
    date: z.string(),
    startTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
    endTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).optional(),
    venue: z.string().min(1),
    guestCount: z.number().int().positive(),
    notes: z.string().optional(),
  }),
  contact: z.object({
    name: z.string().min(2),
    email: z.string().email(),
    phone: z.string().min(8),
  }),
});

export const updateBookingSchema = createBookingSchema.partial();

export const changeStatusSchema = z.object({
  status: z.enum(['CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 'REJECTED']),
  note: z.string().optional(),
});

export const cancelBookingSchema = z.object({
  reason: z.string().min(1),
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
