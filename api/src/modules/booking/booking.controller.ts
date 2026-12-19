import type { RequestHandler } from 'express';

export interface BookingController {
  create: RequestHandler;
  list: RequestHandler;
  detail: RequestHandler;
  update: RequestHandler;
  cancel: RequestHandler;
  confirm: RequestHandler;
  changeStatus: RequestHandler;
  reschedule: RequestHandler;
  timeline: RequestHandler;
}
