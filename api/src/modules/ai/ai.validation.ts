import { z } from 'zod';

export const chatSchema = z.object({
  message: z.string().min(1).max(1000),
  conversationId: z.string().optional(),
});

export const recommendationSchema = z.object({
  eventType: z.enum(['WEDDING', 'CORPORATE', 'BIRTHDAY', 'OTHER']),
  guestCount: z.number().int().positive(),
  preferredDate: z.string().optional(),
  city: z.string().optional(),
  budgetMinor: z.number().int().nonnegative().optional(),
  currency: z.string().length(3),
  preferences: z.array(z.string()).default([]),
});

export const bookingSuggestionParamsSchema = z.object({
  bookingId: z.string().min(1),
});

export const summarizeBookingSchema = z.object({
  bookingId: z.string().min(1),
  includePaymentStatus: z.boolean().default(false),
});

export type ChatInput = z.infer<typeof chatSchema>;
export type RecommendationSchemaInput = z.infer<typeof recommendationSchema>;
export type BookingSuggestionParams = z.infer<typeof bookingSuggestionParamsSchema>;
export type SummarizeBookingInput = z.infer<typeof summarizeBookingSchema>;
