import { config as loadDotEnv } from 'dotenv';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

// Resolve the API's environment file from this module so startup works whether
// the process is launched from the repository root or the api directory.
loadDotEnv({ path: fileURLToPath(new URL('../../.env', import.meta.url)) });

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().max(65535).default(5000),
  CLIENT_URL: z.string().url().default('http://localhost:3000'),
  CLIENT_URLS: z.string().trim().optional(),
  MONGODB_URI: z.string().trim().optional(),
  DATABASE_NAME: z.string().trim().min(1).default('feastify'),
  BETTER_AUTH_SECRET: z.string().trim().optional(),
  BETTER_AUTH_URL: z.string().url().default('http://localhost:5000'),
  GOOGLE_CLIENT_ID: z.string().trim().optional(),
  GOOGLE_CLIENT_SECRET: z.string().trim().optional(),
  STRIPE_SECRET_KEY: z.string().trim().optional(),
  STRIPE_WEBHOOK_SECRET: z.string().trim().optional(),
  GEMINI_API_KEY: z.string().trim().optional(),
});

export interface Env {
  nodeEnv: 'development' | 'production' | 'test';
  port: number;
  clientUrl: string;
  clientOrigins: string[];
  mongoUri?: string;
  mongoDbName: string;
  betterAuthSecret?: string;
  betterAuthUrl: string;
  googleClientId?: string;
  googleClientSecret?: string;
  stripeSecretKey?: string;
  stripeWebhookSecret?: string;
  geminiApiKey?: string;
}

function toOrigin(value: string): string | null {
  try {
    return new URL(value.trim()).origin;
  } catch {
    return null;
  }
}

export function parseEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const result = envSchema.safeParse(source);

  if (!result.success) {
    const issues = result.error.issues
      .map((issue) => `${issue.path.join('.') || 'env'}: ${issue.message}`)
      .join('\n');

    throw new Error(`Invalid environment configuration:\n${issues}`);
  }

  const primaryOrigin = toOrigin(result.data.CLIENT_URL) ?? 'http://localhost:3000';
  const extraOrigins = (result.data.CLIENT_URLS ?? '')
    .split(',')
    .map(toOrigin)
    .filter((origin): origin is string => Boolean(origin));
  const requiredOrigins = ['https://caterpro-two.vercel.app', 'http://localhost:3000'];
  const devOrigins =
    result.data.NODE_ENV === 'development' && primaryOrigin === 'http://localhost:3000'
      ? ['http://localhost:3001']
      : [];
  const clientOrigins = [
    ...new Set([primaryOrigin, ...extraOrigins, ...requiredOrigins, ...devOrigins]),
  ];

  return {
    nodeEnv: result.data.NODE_ENV,
    port: result.data.PORT,
    clientUrl: primaryOrigin,
    clientOrigins,
    mongoUri: result.data.MONGODB_URI || undefined,
    mongoDbName: result.data.DATABASE_NAME,
    betterAuthSecret: result.data.BETTER_AUTH_SECRET || undefined,
    betterAuthUrl: result.data.BETTER_AUTH_URL,
    googleClientId: result.data.GOOGLE_CLIENT_ID || undefined,
    googleClientSecret: result.data.GOOGLE_CLIENT_SECRET || undefined,
    stripeSecretKey: result.data.STRIPE_SECRET_KEY || undefined,
    stripeWebhookSecret: result.data.STRIPE_WEBHOOK_SECRET || undefined,
    geminiApiKey: result.data.GEMINI_API_KEY || undefined,
  };
}

export const env = parseEnv();
