import { z } from 'zod';

export const analyticsRangeSchema = z.object({
  from: z.string().date(),
  to: z.string().date(),
});

export const granularitySchema = z.enum(['day', 'week', 'month']).default('month');

export type AnalyticsRangeInput = z.infer<typeof analyticsRangeSchema>;
export type GranularityInput = z.infer<typeof granularitySchema>;
