import { createApp } from './app.js';
import { env } from './config/env.js';

function start(): void {
  const app = createApp();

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

try {
  start();
} catch (error) {
  console.error('Failed to start Feastify API', error);
  process.exitCode = 1;
}
