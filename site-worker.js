const API_ORIGIN = "https://amir-api.internal";

export default {
  async fetch(request, env) {
    const incoming = new URL(request.url);

    if (incoming.pathname.startsWith("/api/")) {
      let apiPath = incoming.pathname.slice("/api".length);
      if (apiPath.length > 1) apiPath = apiPath.replace(/\/+$/, "");
      const upstream = new URL(apiPath || "/", API_ORIGIN);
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
        // The incoming browser Content-Length may not match the streamed body
        // after the Worker forwards it through the service binding.
        headers.delete("content-length");
        init.body = request.body;
      }

      try {
        return await env.API.fetch(new Request(upstream, init));
      } catch (error) {
        return Response.json({
          error: "API proxy request failed",
          detail: String(error?.message || error || "Unknown proxy error"),
          path: incoming.pathname
        }, {
          status: 502,
          headers: { "Cache-Control": "no-store" }
        });
      }
    }

    return env.ASSETS.fetch(request);
  }
};
