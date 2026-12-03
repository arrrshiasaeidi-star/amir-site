const API_ORIGIN = "https://amir-api.internal";

export default {
  async fetch(request, env) {
    const incoming = new URL(request.url);

    if (incoming.pathname === "/api/_proxy-health") {
      const probeUrl = new URL("/health", API_ORIGIN);
      const probeHeaders = new Headers(request.headers);
      probeHeaders.delete("host");
      probeHeaders.delete("origin");
      const probe = await env.API.fetch(new Request(probeUrl, {
        method: "GET",
        headers: probeHeaders
      }));
      return Response.json({ url: probeUrl.toString(), status: probe.status, body: await probe.text() });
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

      const response = await env.API.fetch(new Request(upstream, init));
      if (incoming.pathname === "/api/health") {
        return Response.json({
          path: incoming.pathname,
          upstream: upstream.toString(),
          method: request.method,
          status: response.status,
          body: await response.clone().text()
        });
      }
      return response;
    }

    return env.ASSETS.fetch(request);
  }
};
