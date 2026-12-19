import { createApp } from './app';
import { connectDatabase } from './config/db';
import { env } from './config/env';

async function start(): Promise<void> {
  await connectDatabase();

  const app = createApp();

  app.listen(env.port, () => {
    console.log(`CaterPro API listening on port ${env.port}`);
  });
}

start().catch((error: unknown) => {
  console.error('Failed to start CaterPro API', error);
  process.exitCode = 1;
});
