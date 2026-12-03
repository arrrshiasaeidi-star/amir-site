const API_ORIGIN = "https://amir-api.arrrshiasaeidi.workers.dev";

export default {
  async fetch(request, env) {
    const incoming = new URL(request.url);

    if (incoming.pathname === "/api/_proxy-health") {
      const probe = await env.API.fetch(new Request("https://amir-api.internal/health"));
      return Response.json({ status: probe.status, body: await probe.text() });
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

      return env.API.fetch(new Request(upstream, init));
    }

    return env.ASSETS.fetch(request);
  }
};
