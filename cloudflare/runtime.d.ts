declare module 'cloudflare:node' {
  import type { Server } from 'node:http';

  export function httpServerHandler(server: Server): {
    fetch(
      request: Request,
      env: Record<string, unknown>,
      ctx: {
        waitUntil(promise: Promise<unknown>): void;
        passThroughOnException(): void;
      }
    ): Promise<Response>;
  };
}
