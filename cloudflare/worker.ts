interface Env {
  ASSETS: {
    fetch(request: Request): Promise<Response>;
  };
  API_ORIGIN: string;
  VERCEL_AUTOMATION_BYPASS_SECRET?: string;
}

function jsonError(message: string, status: number): Response {
  return new Response(JSON.stringify({ error: message }), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const incoming = new URL(request.url);

    // The Express API remains hosted on Vercel; Cloudflare proxies API calls
    // without exposing the Vercel protection-bypass secret to the browser.
    if (incoming.pathname === "/api" || incoming.pathname.startsWith("/api/")) {
      if (!env.API_ORIGIN) {
        return jsonError("API_ORIGIN is not configured.", 503);
      }

      let upstream: URL;
      try {
        upstream = new URL(env.API_ORIGIN);
      } catch {
        return jsonError("API_ORIGIN is invalid.", 503);
      }

      if (upstream.protocol !== "https:") {
        return jsonError("API_ORIGIN must use HTTPS.", 503);
      }

      upstream.pathname = `${upstream.pathname.replace(/\/$/, "")}${incoming.pathname}`;
      upstream.search = incoming.search;

      const headers = new Headers(request.headers);
      headers.delete("host");
      if (env.VERCEL_AUTOMATION_BYPASS_SECRET) {
        headers.set("x-vercel-protection-bypass", env.VERCEL_AUTOMATION_BYPASS_SECRET);
      }

      const init: RequestInit = {
        method: request.method,
        headers,
        redirect: "manual",
      };
      if (request.method !== "GET" && request.method !== "HEAD") {
        init.body = request.body;
      }

      return fetch(new Request(upstream.toString(), init));
    }

    return env.ASSETS.fetch(request);
  },
};
