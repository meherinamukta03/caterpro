import { createAuthClient } from 'better-auth/react';

import { getApiBaseUrl, getAppUrl } from './env';

function getAuthUrl(): string {
  return getApiBaseUrl().replace(/\/api\/?$/, '');
}

export const authClient = createAuthClient({
  baseURL: getAuthUrl(),
});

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

export const { signIn, signUp, signOut, useSession } = authClient;
