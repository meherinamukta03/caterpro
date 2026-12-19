import { z } from 'zod';

export const checkoutSchema = z.object({
  bookingId: z.string().min(1),
});

export const paymentFilterSchema = z.object({
  bookingId: z.string().optional(),
  status: z.enum(['UNPAID', 'PENDING', 'PAID', 'FAILED', 'REFUNDED']).optional(),
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
});

export const webhookParamsSchema = z.object({
  provider: z.string().min(1),
});

export type CheckoutInput = z.infer<typeof checkoutSchema>;
export type PaymentFilterInput = z.infer<typeof paymentFilterSchema>;
export type WebhookParamsInput = z.infer<typeof webhookParamsSchema>;
