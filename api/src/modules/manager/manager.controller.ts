import type { RequestHandler } from 'express';

export interface ManagerController {
  dashboard: RequestHandler;
  bookings: RequestHandler;
  bookingDetail: RequestHandler;
  payments: RequestHandler;
  customers: RequestHandler;
  customerDetail: RequestHandler;
  revenueReport: RequestHandler;
  packageReport: RequestHandler;
}
