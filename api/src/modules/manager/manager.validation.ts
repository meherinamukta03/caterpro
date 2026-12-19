import { z } from 'zod';

export const dashboardQuerySchema = z.object({
  from: z.string().date().optional(),
  to: z.string().date().optional(),
});

export const reportQuerySchema = z.object({
  from: z.string().date(),
  to: z.string().date(),
  granularity: z.enum(['day', 'week', 'month']).default('month'),
});

export type DashboardQueryInput = z.infer<typeof dashboardQuerySchema>;
export type ReportQueryInput = z.infer<typeof reportQuerySchema>;
