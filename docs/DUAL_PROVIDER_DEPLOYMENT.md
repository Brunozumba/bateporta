# BatePorta — Vercel + Cloudflare Workers

## Architecture

The application has one provider-neutral Express API in `server/app.ts`.

- **Vercel:** `api/[...path].ts` imports the API app directly and runs it as a Serverless Function on Node.js 22.
- **Cloudflare Workers:** `cloudflare/worker.ts` starts the same Express API through Cloudflare's `httpServerHandler` Node.js HTTP integration. Static frontend files are served by the Workers Assets binding.
- **Database:** both providers connect directly to the same Neon PostgreSQL database through the existing `@neondatabase/serverless` HTTP driver. No TCP PostgreSQL driver is required.
- **Authentication:** the same bearer-token implementation is used on both providers. Tokens are not bound to a hostname. Set the same `SESSION_SECRET` on both providers so tokens signed by either runtime can be verified by the other.
- **No Vercel proxy dependency:** Cloudflare handles API requests itself; `API_ORIGIN` and the Vercel bypass secret are no longer required by the Worker.

Cloudflare's Node.js HTTP server integration supports Express on Workers. The Worker compatibility date is after 2026-08-04, when Node.js compatibility is enabled by default; `nodejs_compat` is also declared explicitly in `wrangler.toml`. Cloudflare documents support for `node:crypto` (including scrypt), `AsyncLocalStorage`, `node:fs`, `node:path`, and Node HTTP server integration. The app still requires Neon in production, so its JSON-file fallback is not used as persistent storage on Workers.

## Required Cloudflare secrets

In **Workers & Pages → bateporta-edge → Settings → Variables and Secrets**, add these as secrets:

| Name | Required | Value |
|---|---:|---|
| `DATABASE_URL` | Yes | Same Neon PostgreSQL connection string used by Vercel |
| `SESSION_SECRET` | Yes | Same stable secret used by Vercel; at least 32 characters |
| `ADMIN_PASSCODE` | Yes for admin setup/login | Same administrative passcode configured in Vercel |
| `RESEND_API_KEY` | Optional | Resend API key, if password recovery email is enabled |
| `RESEND_FROM_EMAIL` | Optional | Verified Resend sender, if password recovery email is enabled |
| `GEMINI_API_KEY` | Optional | Only if Gemini features are enabled |

The non-secret variable `NODE_ENV=production` is already declared in `wrangler.toml`.

Do not add `API_ORIGIN` or `VERCEL_AUTOMATION_BYPASS_SECRET`: the Worker no longer forwards API requests to Vercel.

## Vercel environment variables

Keep the existing Vercel configuration. Confirm these values are present for Production and Preview as appropriate:

- `DATABASE_URL`
- `SESSION_SECRET` (same value as Cloudflare)
- `ADMIN_PASSCODE`
- `RESEND_API_KEY` and `RESEND_FROM_EMAIL`, if email recovery is enabled
- `GEMINI_API_KEY`, if Gemini features are enabled
- `APP_URL`, if used by any future absolute-link integration

Set `NODE_ENV=production` through the provider's production runtime; do not hard-code credentials in source files.

## Build and deploy

### Cloudflare Workers

- Configuration file: `wrangler.toml`
- Worker entrypoint: `cloudflare/worker.ts`
- Static assets: `public/`
- Compatibility date: `2026-12-27`
- Compatibility flag: `nodejs_compat`
- Build assets with `npm run build`.
- Deploy with `npx wrangler deploy --config wrangler.toml`.

For local edge-runtime validation, use `npx wrangler dev --config wrangler.toml` after setting the required local secrets in a non-committed `.dev.vars` file. Never commit `.dev.vars`.

### Vercel

- Framework: Vite
- Build command: `npm run build`
- Output directory: `public`
- Runtime: Node.js 22.x
- API entrypoint: `api/[...path].ts`

Do not use `@cloudflare/next-on-pages` or `@opennextjs/cloudflare`: this is a Vite + Express project, not Next.js.

## Operational checks required before production

Run these against each provider independently:

1. `GET /api/health` returns HTTP 200 and reports the Neon database as connected.
2. `GET /api/catalog` and `GET /api/packages` return HTTP 200.
3. Register a new test account, log in, fetch `/api/auth/me`, and confirm the same account is visible from the other provider.
4. Update workspace data through one provider and verify it persists when read through the other.
5. Test admin login and role-protected routes.
6. Test password-reset email only when Resend is configured.
7. Test order creation and payment status updates without using real payments.
8. Confirm that no secrets appear in frontend assets, logs, or Git history.

A successful build alone does not establish production readiness. Both runtimes must pass the HTTP and cross-provider persistence tests before the PR is merged or either production route is changed.
