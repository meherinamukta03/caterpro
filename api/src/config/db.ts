import mongoose from 'mongoose';

import { env } from './env.js';

export function hasMongoConfig(): boolean {
  return Boolean(env.mongoUri && /^mongodb(\+srv)?:\/\//.test(env.mongoUri));
}

/**
 * Feastify uses a single shared MongoDB Atlas connection. The Better Auth
 * MongoDB adapter reuses the native driver handle from this connection so no
 * second client (and no second set of credentials) is ever created.
 */
export function getDatabase(): NonNullable<mongoose.Connection['db']> {
  const db = mongoose.connection.db;

  if (!db) {
    throw new Error('MongoDB connection is not initialized');
  }

  return db;
}

export async function connectDatabase(): Promise<void> {
  if (!hasMongoConfig()) {
    throw new Error('MONGODB_URI is not configured with a MongoDB Atlas connection string');
  }

  if (env.mongoUri?.includes('<') || env.mongoUri?.includes('>')) {
    throw new Error(
      'MONGODB_URI still contains a placeholder. Set it to your MongoDB Atlas connection string in api/.env.',
    );
  }

  // Local MongoDB is intentionally not supported by this deployment.
  if (/@?(localhost|127\.0\.0\.1)(:|\/|$)/.test(env.mongoUri ?? '')) {
    throw new Error(
      'MONGODB_URI must point to MongoDB Atlas. Local MongoDB is not supported.',
    );
  }

  if (mongoose.connection.readyState === 1) return;

  if (mongoose.connection.readyState === 2) {
    await mongoose.connection.asPromise();
    return;
  }

  await mongoose.connect(env.mongoUri ?? '', {
    dbName: env.mongoDbName,
    maxPoolSize: 10,
    serverSelectionTimeoutMS: 10000,
  });
}

export async function disconnectDatabase(): Promise<void> {
  await mongoose.disconnect();
}
