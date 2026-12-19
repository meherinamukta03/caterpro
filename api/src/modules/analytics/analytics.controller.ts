import type { RequestHandler } from 'express';

export interface AnalyticsController {
  overview: RequestHandler;
  revenue: RequestHandler;
  packages: RequestHandler;
}
