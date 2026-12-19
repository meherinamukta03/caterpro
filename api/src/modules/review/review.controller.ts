import type { RequestHandler } from 'express';

export interface ReviewController {
  list: RequestHandler;
  detail: RequestHandler;
  create: RequestHandler;
  update: RequestHandler;
  remove: RequestHandler;
}
