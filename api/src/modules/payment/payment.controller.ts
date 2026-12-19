import type { RequestHandler } from 'express';

// No manual "mark as paid" handler is defined. Payment state comes from provider events.
export interface PaymentController {
  checkout: RequestHandler;
  list: RequestHandler;
  detail: RequestHandler;
  byBooking: RequestHandler;
  webhook: RequestHandler;
}
