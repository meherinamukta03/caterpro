import { createAuthClient } from 'better-auth/react';

import { getApiBaseUrl } from './env';

function getAuthUrl(): string {
  return getApiBaseUrl().replace(/\/api\/?$/, '');
}

export const authClient = createAuthClient({
  baseURL: getAuthUrl(),
});

export const { signIn, signUp, signOut, useSession } = authClient;
