import type { Principal } from './auth.js';

declare global {
  namespace Express {
    interface Request {
      user?: Principal;
      requestId?: string;
    }
  }
}

export {};
