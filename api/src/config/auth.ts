import { randomBytes } from 'node:crypto';

import { betterAuth } from 'better-auth';
import { mongodbAdapter } from 'better-auth/adapters/mongodb';
import { jwt } from 'better-auth/plugins/jwt';

import { ROLES, type Role } from '../constants/roles.js';
import { getDatabase } from './db.js';
import { env } from './env.js';

/** Shared, explicit audience so the API and client never rely on implicit defaults. */
export const JWT_AUDIENCE = 'feastify-web';

function resolveSecret(): string {
  if (env.betterAuthSecret) return env.betterAuthSecret;

  if (env.nodeEnv === 'production') {
    throw new Error('BETTER_AUTH_SECRET must be configured in production');
  }

  // Development-only fallback: sessions are invalidated on restart, which is
  // preferable to committing a secret to source control.
  const generated = randomBytes(32).toString('hex');
  console.warn(
    '[auth] BETTER_AUTH_SECRET is not set; using an ephemeral development secret.',
  );
  return generated;
}

function readRole(value: unknown): Role | null {
  return ROLES.find((role): role is Role => role === value) ?? null;
}

/**
 * Build the single Better Auth instance used by both the Express HTTP handler
 * and the API middleware (session lookup + JWT verification).
 *
 * The MongoDB adapter is created from the existing Mongoose connection, so
 * there is exactly one connection to MongoDB Atlas.
 */
export function createAuth() {
  const googleProvider =
    env.googleClientId && env.googleClientSecret
      ? {
          google: {
            clientId: env.googleClientId,
            clientSecret: env.googleClientSecret,
          },
        }
      : undefined;

  return betterAuth({
    baseURL: env.betterAuthUrl,
    secret: resolveSecret(),
    trustedOrigins: env.clientOrigins,

    database: mongodbAdapter(getDatabase(), { debugLogs: false }),

    emailAndPassword: {
      enabled: true,
      minPasswordLength: 8,
      maxPasswordLength: 128,
    },

    // `input: false` guarantees no client (registration included) can set a
    // role. Every new user - email/password or Google - gets CUSTOMER.
    user: {
      additionalFields: {
        role: {
          type: 'string',
          required: true,
          defaultValue: 'CUSTOMER',
          input: false,
          returned: true,
        },
        isActive: { type: 'boolean', required: true, defaultValue: true, input: false, returned: true },
        phone: { type: 'string', required: false, input: false, returned: true },
        address: { type: 'string', required: false, input: false, returned: true },
        businessName: { type: 'string', required: false, input: false, returned: true },
        businessDescription: { type: 'string', required: false, input: false, returned: true },
        businessPhone: { type: 'string', required: false, input: false, returned: true },
        businessAddress: { type: 'string', required: false, input: false, returned: true },
        businessImage: { type: 'string', required: false, input: false, returned: true },
      },
    },

    account: {
      accountLinking: {
        enabled: true,
        trustedProviders: ['google'],
        updateUserInfoOnLink: false,
        // Better Auth's default local-email verification check stays enabled.
        // Google identities are linked only when Google verifies the email,
        // and the existing local account has also verified its email.
      },
    },

    session: {
      expiresIn: 60 * 60 * 24 * 7,
      updateAge: 60 * 60 * 24,
      cookieCache: {
        enabled: true,
        maxAge: 5 * 60,
      },
    },

    advanced: {
      cookiePrefix: 'feastify',
      useSecureCookies: env.nodeEnv === 'production',
      ...(env.nodeEnv === 'production'
        ? {
            defaultCookieAttributes: {
              sameSite: 'none' as const,
              secure: true,
            },
          }
        : {}),
    },

    socialProviders: googleProvider,

    plugins: [
      jwt({
        jwt: {
          issuer: env.betterAuthUrl,
          audience: JWT_AUDIENCE,
          expirationTime: '15m',
          definePayload: ({ user, session }) => {
            const candidate = user as Record<string, unknown>;

            return {
              role: readRole(candidate.role) ?? 'CUSTOMER',
              sessionId: session.id,
              name: user.name,
              email: user.email,
            };
          },
        },
      }),
    ],
  });
}

export type Auth = ReturnType<typeof createAuth>;

let authInstance: Auth | undefined;

/** Lazily create the shared instance after the database connection is ready. */
export function getAuth(): Auth {
  if (!authInstance) {
    authInstance = createAuth();
  }
  return authInstance;
}
