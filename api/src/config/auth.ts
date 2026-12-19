import { env } from './env';

export interface AuthConfig {
  appName: string;
  baseURL?: string;
  secret?: string;
  trustedOrigins: string[];
}

export const authConfig: AuthConfig = {
  appName: 'CaterPro',
  baseURL: env.betterAuthUrl,
  secret: env.betterAuthSecret,
  trustedOrigins: env.corsOrigins,
};
