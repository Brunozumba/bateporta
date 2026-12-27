import type { Request, Response } from 'express';
// Explicit .ts extension avoids Node ESM resolving the sibling ./server/ directory.
import { createApp } from '../server.ts';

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
