const API_ORIGIN = "https://amir-api.arrrshiasaeidi.workers.dev";

export default {
  async fetch(request, env) {
    const incoming = new URL(request.url);

    if (incoming.pathname === "/api/_proxy-health") {
      return Response.json({ ok: true, service: "amir-storefront-proxy" });
    }

    if (incoming.pathname.startsWith("/api/")) {
      const upstream = new URL(incoming.pathname.slice("/api".length), API_ORIGIN);
      upstream.search = incoming.search;
      return fetch(new Request(upstream, request));
    }

    return env.ASSETS.fetch(request);
  }
};
