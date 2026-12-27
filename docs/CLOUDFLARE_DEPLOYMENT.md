# Cloudflare deployment

BatePorta uses a full Cloudflare Worker (`bateporta-edge`) for the frontend edge and API reverse proxy. The existing `bateporta` Static Assets project is not suitable for this architecture because it does not support runtime variables or bindings. Keep that project unchanged until the new Worker has passed end-to-end tests. The Express application and Neon database remain hosted on Vercel.

## Build configuration

- Build command: `npm run build`
- Deploy command: `npx wrangler deploy`
- Wrangler configuration: `wrangler.toml`
- Static asset directory: `public`
- Worker entrypoint: `cloudflare/worker.ts`

The Worker serves the Vite single-page application from Cloudflare assets and forwards only `/api/*` requests to the Vercel API origin. API responses are not cached by this Worker.

## Required Cloudflare secret

Configure `VERCEL_AUTOMATION_BYPASS_SECRET` as a **Secret** for the Worker (Preview and Production environments as appropriate). Its value must be the Vercel project's Protection Bypass for Automation secret. Never commit this value or expose it to browser code.

The `API_ORIGIN` value in `wrangler.toml` is the Vercel branch deployment alias for Preview. Update the Production environment to the production Vercel origin only after the production backend has passed end-to-end tests.

## Safety

Do not promote the Cloudflare Production deployment or change the Vercel production deployment until health, authentication, persistence, and payment-related tests pass.
