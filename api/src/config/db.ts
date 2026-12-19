import mongoose from 'mongoose';

import { env } from './env';

export async function connectDatabase(): Promise<void> {
  if (!env.mongoUri) {
    throw new Error('MONGODB_URI is not configured');
  }

  await mongoose.connect(env.mongoUri, {
    dbName: env.mongoDbName,
  });
}

export async function disconnectDatabase(): Promise<void> {
  await mongoose.disconnect();
}
