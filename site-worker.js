const API_ORIGIN = "https://amir-api.arrrshiasaeidi.workers.dev";

export default {
  async fetch(request, env) {
    const incoming = new URL(request.url);

    if (incoming.pathname === "/api/_proxy-health") {
      const probe = await fetch(API_ORIGIN + "/health");
      return Response.json({
        ok: probe.ok,
        status: probe.status,
        body: await probe.text(),
        service: "amir-storefront-proxy"
      });
    }

    if (incoming.pathname.startsWith("/api/")) {
      const upstream = new URL(incoming.pathname.slice("/api".length), API_ORIGIN);
      upstream.search = incoming.search;

      const headers = new Headers(request.headers);
      headers.delete("host");
      headers.delete("origin");

      const init = {
        method: request.method,
        headers,
        redirect: "manual"
      };

      if (request.method !== "GET" && request.method !== "HEAD") {
        init.body = request.body;
      }

      return fetch(new Request(upstream, init));
    }

    return env.ASSETS.fetch(request);
  }
};
