import type { RequestHandler } from 'express';

export interface UserController {
  me: RequestHandler;
  updateMe: RequestHandler;
  list: RequestHandler;
  detail: RequestHandler;
  update: RequestHandler;
  remove: RequestHandler;
  changeRole: RequestHandler;
  changeStatus: RequestHandler;
}
