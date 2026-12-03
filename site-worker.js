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
        headers
      };

      if (request.method !== "GET" && request.method !== "HEAD") {
        init.body = request.body;
      }

      const response = await env.API.fetch(new Request(upstream, init));
      if (apiPath.includes("health")) {
        return Response.json({
          incomingPath: incoming.pathname,
          apiPath,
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
