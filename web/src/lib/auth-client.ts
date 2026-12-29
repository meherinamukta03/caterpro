import { jwtClient } from 'better-auth/client/plugins';
import { createAuthClient } from 'better-auth/react';

import { getApiBaseUrl, getAppUrl } from './env';

function getAuthUrl(): string {
  return getApiBaseUrl().replace(/\/api\/?$/, '');
}

export const authClient = createAuthClient({
  baseURL: getAuthUrl(),
  plugins: [jwtClient()],
});

const TOKEN_REFRESH_BUFFER_MS = 30_000;
let cachedToken: string | null = null;
let cachedTokenExpMs = 0;
let pendingTokenRequest: Promise<string | null> | null = null;

function parseJwtExpiryMs(token: string): number {
  try {
    const [, payloadSegment] = token.split('.');
    if (!payloadSegment) return 0;
    const base64 = payloadSegment.replace(/-/g, '+').replace(/_/g, '/');
    const json = atob(base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '='));
    const payload = JSON.parse(json) as { exp?: unknown };
    return typeof payload.exp === 'number' ? payload.exp * 1000 : 0;
  } catch {
    return 0;
  }
}

export function clearJwtTokenCache(): void {
  cachedToken = null;
  cachedTokenExpMs = 0;
  pendingTokenRequest = null;
}

/**
 * Retrieve a short-lived Better Auth JWT for `Authorization: Bearer <token>`.
 * Uses an in-memory cache and refreshes automatically before expiry.
 */
export async function getJwtToken(forceRefresh = false): Promise<string | null> {
  if (typeof window === 'undefined') return null;

  if (!forceRefresh && cachedToken && Date.now() < cachedTokenExpMs - TOKEN_REFRESH_BUFFER_MS) {
    return cachedToken;
  }

  if (pendingTokenRequest) {
    return pendingTokenRequest;
  }

  pendingTokenRequest = (async () => {
    try {
      const { data, error } = await authClient.token();
      const token = !error && data?.token ? data.token : null;
      if (!token) {
        clearJwtTokenCache();
        return null;
      }
      cachedToken = token;
      cachedTokenExpMs = parseJwtExpiryMs(token) || Date.now() + 14 * 60_000;
      return token;
    } catch {
      clearJwtTokenCache();
      return null;
    } finally {
      pendingTokenRequest = null;
    }
  })();

  return pendingTokenRequest;
}

/** Better Auth resolves relative callback URLs against its API base URL. */
export function getAuthReturnUrls() {
  const frontendBase =
    (typeof window !== 'undefined' ? window.location.origin : undefined) ||
    getAppUrl() ||
    'http://localhost:3000';
  const base = frontendBase.endsWith('/') ? frontendBase : `${frontendBase}/`;
  return {
    callbackURL: new URL('/auth/callback', base).toString(),
    // Better Auth appends the concrete OAuth error code itself.
    errorCallbackURL: new URL('/login', base).toString(),
  };
}

export const { signIn, signUp, useSession } = authClient;

export async function signOut(...args: Parameters<typeof authClient.signOut>) {
  clearJwtTokenCache();
  return authClient.signOut(...args);
}
