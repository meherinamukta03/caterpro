import mongoose from 'mongoose';

import { env } from './env.js';

export function hasMongoConfig(): boolean {
  return Boolean(env.mongoUri && /^mongodb(\+srv)?:\/\//.test(env.mongoUri));
}

export async function connectDatabase(): Promise<void> {
  if (!hasMongoConfig()) {
    throw new Error('MONGODB_URI is not configured');
  }

  if (mongoose.connection.readyState === 1) return;

  if (mongoose.connection.readyState === 2) {
    await mongoose.connection.asPromise();
    return;
  }

  await mongoose.connect(env.mongoUri ?? '', {
    dbName: env.mongoDbName,
  });
}

export async function disconnectDatabase(): Promise<void> {
  await mongoose.disconnect();
}
