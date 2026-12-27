import type { Request, Response } from 'express';
// Import the provider-neutral API app directly; do not load the local Vite/Node bootstrap in serverless functions.
import { createApp } from '../server/app.js';

let appPromise: ReturnType<typeof createApp> | undefined;

export default async function handler(req: Request, res: Response): Promise<void> {
  try {
    appPromise ??= createApp();
    const app = await appPromise;
    app(req, res);
  } catch (error) {
    appPromise = undefined;
    console.error('BatePorta serverless initialization failed:', error);
    if (!res.headersSent) {
      res.status(503).json({ error: 'O serviço está temporariamente indisponível.' });
    }
  }
}
