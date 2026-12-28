import type { Request, Response } from 'express';
import { createApp } from '../src/app.js';

let appPromise: ReturnType<typeof createApp> | undefined;

export default async function handler(req: Request, res: Response) {
  try {
    appPromise ??= createApp();

    const app = await appPromise;
    return app(req, res);
  } catch (error) {
    console.error('Vercel API initialization failed:', error);

    return res.status(500).json({
      success: false,
      message: 'Internal Server Error',
    });
  }
}