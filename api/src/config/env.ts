import 'dotenv/config';

function readString(name: string, fallback?: string): string | undefined {
  const value = process.env[name];
  return value === undefined || value === '' ? fallback : value;
}

function readNumber(name: string, fallback: number): number {
  const raw = readString(name);
  if (raw === undefined) return fallback;

  const parsed = Number(raw);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function readList(name: string): string[] {
  return (readString(name) ?? '')
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean);
}

export const env = {
  nodeEnv: readString('NODE_ENV', 'development') as 'development' | 'production' | 'test',
  port: readNumber('PORT', 4000),

  mongoUri: readString('MONGODB_URI'),
  mongoDbName: readString('MONGODB_DB_NAME', 'caterpro'),

  betterAuthUrl: readString('BETTER_AUTH_URL'),
  betterAuthSecret: readString('BETTER_AUTH_SECRET'),
  corsOrigins: readList('CORS_ORIGIN'),

  defaultCurrency: readString('DEFAULT_CURRENCY', 'BDT'),
  logLevel: readString('LOG_LEVEL', 'info'),

  paymentProvider: readString('PAYMENT_PROVIDER'),
  paymentApiKey: readString('PAYMENT_API_KEY'),
  paymentWebhookSecret: readString('PAYMENT_WEBHOOK_SECRET'),

  aiProvider: readString('AI_PROVIDER'),
  aiApiKey: readString('AI_API_KEY'),
  aiModel: readString('AI_MODEL'),
  aiTimeoutMs: readNumber('AI_TIMEOUT_MS', 15000),

  rateLimitWindowMs: readNumber('RATE_LIMIT_WINDOW_MS', 900000),
  rateLimitMax: readNumber('RATE_LIMIT_MAX', 100),
  uploadDir: readString('UPLOAD_DIR', './uploads'),
  maxUploadMb: readNumber('MAX_UPLOAD_MB', 5),
} as const;
