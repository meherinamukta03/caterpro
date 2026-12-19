import type { RequestHandler } from 'express';

export interface CategoryController {
  list: RequestHandler;
  detail: RequestHandler;
  create: RequestHandler;
  update: RequestHandler;
  remove: RequestHandler;
  setActive: RequestHandler;
}
