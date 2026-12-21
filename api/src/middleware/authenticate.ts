import type { RequestHandler } from 'express';
import { fromNodeHeaders } from 'better-auth/node';

import { getAuth } from '../config/auth.js';
import { ROLES, type Role } from '../constants/roles.js';
import type { Principal } from '../types/auth.js';
import { AppError } from '../utils/app-error.js';

interface UserRecord {
  id: string;
  role?: unknown;
  email?: string | null;
}

interface SessionRecord {
  id: string;
  userId: string;
  expiresAt: Date | string;
}

function readRole(value: unknown): Role | null {
  return ROLES.find((role): role is Role => role === value) ?? null;
}

/**
 * Shared authentication middleware for every protected API.
 *
 * - A Bearer token is verified through the Better Auth JWT plugin. The role is
 *   always re-read from MongoDB so stale JWT claims cannot grant access.
 * - Without a Bearer token we fall back to the Better Auth session cookie.
 */
export const authenticate: RequestHandler = async (req, _res, next) => {
  try {
    const auth = getAuth();
    const authorization = req.get('authorization');
    let principal: Principal;

    if (authorization?.toLowerCase().startsWith('bearer ')) {
      const token = authorization.slice(7).trim();

      if (!token) {
        throw new AppError('Invalid authentication token.', 401, 'TOKEN_INVALID');
      }

      const { payload } = await auth.api.verifyJWT({ body: { token } });

      if (!payload?.sub) {
        throw new AppError('Invalid or expired authentication token.', 401, 'TOKEN_INVALID');
      }

      const ctx = await auth.$context;
      const user = await ctx.adapter.findOne<UserRecord>({
        model: 'user',
        where: [{ field: 'id', value: payload.sub }],
      });

      if (!user) {
        throw new AppError('Invalid or expired authentication token.', 401, 'TOKEN_INVALID');
      }

      const sessionId =
        typeof payload.sessionId === 'string' ? payload.sessionId : undefined;

      if (sessionId) {
        const session = await ctx.adapter.findOne<SessionRecord>({
          model: 'session',
          where: [{ field: 'id', value: sessionId }],
        });

        if (!session || new Date(session.expiresAt).getTime() <= Date.now()) {
          throw new AppError('This session has expired.', 401, 'TOKEN_REVOKED');
        }
      }

      principal = {
        id: payload.sub,
        role: readRole(user.role) ?? readRole(payload.role) ?? 'CUSTOMER',
        sessionId,
        email: user.email ?? undefined,
      };
    } else {
      const session = await auth.api.getSession({
        headers: fromNodeHeaders(req.headers),
      });

      if (!session?.session || !session.user) {
        throw new AppError('Authentication required.', 401, 'UNAUTHENTICATED');
      }

      principal = {
        id: session.user.id,
        role: readRole(session.user.role) ?? 'CUSTOMER',
        sessionId: session.session.id,
        email: session.user.email,
      };
    }

    req.user = principal;
    next();
  } catch (error) {
    next(error);
  }
};
