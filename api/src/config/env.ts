import 'dotenv/config';

import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().int().positive().max(65535).default(5000),
  CLIENT_URL: z.string().url().default('http://localhost:3000'),
  MONGODB_URI: z.string().trim().optional(),
  DATABASE_NAME: z.string().trim().min(1).default('feastify'),
});

export interface Env {
  nodeEnv: 'development' | 'production' | 'test';
  port: number;
  clientUrl: string;
  mongoUri?: string;
  mongoDbName: string;
}

export function parseEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const result = envSchema.safeParse(source);

  if (!result.success) {
    const issues = result.error.issues
      .map((issue) => `${issue.path.join('.') || 'env'}: ${issue.message}`)
      .join('\n');

    throw new Error(`Invalid environment configuration:\n${issues}`);
  }

  return {
    nodeEnv: result.data.NODE_ENV,
    port: result.data.PORT,
    clientUrl: result.data.CLIENT_URL,
    mongoUri: result.data.MONGODB_URI || undefined,
    mongoDbName: result.data.DATABASE_NAME,
  };
}

export const env = parseEnv();
