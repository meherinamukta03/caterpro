import { Router } from 'express';

/**
 * Better Auth owns every /api/auth/* endpoint (sign-up, sign-in, social OAuth,
 * session, sign-out and the JWT plugin's /token + /jwks routes). Its handler is
 * mounted in app.ts before express.json, so this router intentionally adds no
 * competing routes.
 */
export const authRoutes = Router();
