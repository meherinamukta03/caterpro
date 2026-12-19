import type { RequestHandler } from 'express';

export interface PackageController {
  list: RequestHandler;
  detail: RequestHandler;
  create: RequestHandler;
  update: RequestHandler;
  remove: RequestHandler;
  updateAvailability: RequestHandler;
  addImage: RequestHandler;
  removeImage: RequestHandler;
}
