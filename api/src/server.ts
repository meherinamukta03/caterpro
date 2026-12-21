import { createApp } from './app.js';
import { env } from './config/env.js';

async function start(): Promise<void> {
  const app = await createApp();

  const server = app.listen(env.port, () => {
    console.log(`Feastify API listening on port ${env.port}`);
  });

  server.on('error', (error: NodeJS.ErrnoException) => {
    if (error.code === 'EADDRINUSE') {
      console.error(`Port ${env.port} is already in use.`);
    } else {
      console.error('Failed to start Feastify API', error);
    }

    process.exitCode = 1;
  });
}

start().catch((error: unknown) => {
  console.error('Failed to start Feastify API', error);
  process.exitCode = 1;
});
