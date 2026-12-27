import { httpServerHandler } from 'cloudflare:node';
import { createServer } from 'node:http';

interface Env extends Record<string, unknown> {
  ASSETS: { fetch(request: Request): Promise<Response> };
  DATABASE_URL: string;
  SESSION_SECRET: string;
  ADMIN_PASSCODE?: string;
  APP_URL?: string;
  RESEND_API_KEY?: string;
  RESEND_FROM_EMAIL?: string;
  GEMINI_API_KEY?: string;
}

interface WorkerExecutionContext {
  waitUntil(promise: Promise<unknown>): void;
  passThroughOnException(): void;
}

interface NodeHttpWorkerHandler {
  fetch(request: Request, env: Env, ctx: WorkerExecutionContext): Promise<Response>;
}

let apiHandlerPromise: Promise<NodeHttpWorkerHandler> | undefined;

function configureRuntime(bindings: Env): void {
  const required: Array<keyof Env> = ['DATABASE_URL', 'SESSION_SECRET'];
  for (const key of required) {
    const value = bindings[key];
    if (typeof value !== 'string' || !value.trim()) {
      throw new Error(`Cloudflare secret/variable ${key} is required.`);
    }
  }

  // The application uses process.env in both Node.js providers. Copy Cloudflare
  // bindings before importing the app because its security configuration is
  // intentionally validated during module initialization.
  process.env.NODE_ENV = 'production';
  process.env.DATABASE_URL = bindings.DATABASE_URL;
  process.env.SESSION_SECRET = bindings.SESSION_SECRET;
  process.env.ADMIN_PASSCODE = bindings.ADMIN_PASSCODE || '';
  process.env.APP_URL = bindings.APP_URL || '';
  process.env.RESEND_API_KEY = bindings.RESEND_API_KEY || '';
  process.env.RESEND_FROM_EMAIL = bindings.RESEND_FROM_EMAIL || '';
  process.env.GEMINI_API_KEY = bindings.GEMINI_API_KEY || '';
}

async function getApiHandler(bindings: Env): Promise<NodeHttpWorkerHandler> {
  if (!apiHandlerPromise) {
    apiHandlerPromise = (async () => {
      configureRuntime(bindings);
      const { createApp } = await import('../server/app.js');
      const app = await createApp();
      const server = createServer(app);
      server.listen(8787);
      return httpServerHandler(server) as NodeHttpWorkerHandler;
    })().catch((error) => {
      apiHandlerPromise = undefined;
      throw error;
    });
  }
  return apiHandlerPromise;
}

export default {
  async fetch(request: Request, bindings: Env, ctx: WorkerExecutionContext): Promise<Response> {
    const pathname = new URL(request.url).pathname;
    if (pathname === '/api' || pathname.startsWith('/api/')) {
      try {
        const handler = await getApiHandler(bindings);
        const incoming = new URL(request.url);
        const headers = new Headers(request.headers);
        headers.set('x-forwarded-host', incoming.host);
        headers.set('x-forwarded-proto', incoming.protocol.slice(0, -1));
        const forwardedRequest = new Request(request, { headers });
        return handler.fetch(forwardedRequest, bindings, ctx);
      } catch (error) {
        console.error('BatePorta Cloudflare API initialization failed:', error);
        return new Response(JSON.stringify({
          error: 'O serviço está temporariamente indisponível.',
        }), {
          status: 503,
          headers: {
            'content-type': 'application/json; charset=utf-8',
            'cache-control': 'no-store',
          },
        });
      }
    }

    return bindings.ASSETS.fetch(request);
  },
};
