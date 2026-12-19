import { createAuthClient } from 'better-auth/react';

import { getAppUrl } from './env';

export const authClient = createAuthClient({
  baseURL: getAppUrl(),
});

export const { signIn, signUp, signOut, useSession } = authClient;
