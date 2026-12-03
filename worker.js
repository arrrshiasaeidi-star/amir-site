import { createToken } from "./auth.js";
import {
  getProducts,
  addProduct,
  deleteProduct
} from "./products.js";

const SITE_ORIGIN =
  "https://still-lake-f90d.arrrshiasaeidi.workers.dev";

const cors = {
  "Access-Control-Allow-Origin": SITE_ORIGIN,
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
  "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
  "Access-Control-Max-Age": "86400"
};

function reply(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      ...cors,
      "Content-Type": "application/json"
    }
  });
}

function bearerToken(req) {
  return req.headers.get("Authorization")?.replace(/^Bearer\s+/i, "") || "";
}

export default {
  async fetch(req, env) {
    const path = new URL(req.url).pathname;

    if (req.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: cors
      });
    }

    try {
      // Health check: verify D1 read and a tiny transactional write/delete.
      // The diagnostic row is inserted and removed in the same D1 batch.
      if (path === "/health" && req.method === "GET") {
        const started = Date.now();
        const id = "health-" + crypto.randomUUID();
        const batch = await env.DB.batch([
          env.DB.prepare(
            "INSERT INTO products(id, name, category, description, image_data) VALUES(?,?,?,?,?)"
          ).bind(id, "__healthcheck__", "kids", "", "health-check"),
          env.DB.prepare("DELETE FROM products WHERE id = ?").bind(id)
        ]);
        return reply({
          ok: true,
          d1_batch: batch.length === 2,
          elapsed_ms: Date.now() - started
        });
      }

      if (path === "/products" && req.method === "GET") {
        return reply(await getProducts(env));
      }

      if (path === "/login" && req.method === "POST") {
        const { password } = await req.json();
        const token = await createToken(password, env);

        if (!token) {
          return reply({ error: "رمز اشتباه است" }, 401);
        }

        return reply({ token });
      }

      if (path === "/products" && req.method === "POST") {
        const contentType = req.headers.get("Content-Type") || "";
        let data;
        if (contentType.includes("application/x-www-form-urlencoded") || contentType.includes("multipart/form-data")) {
          const form = await req.formData();
          data = Object.fromEntries(form.entries());
        } else {
          data = await req.json();
        }
        // پشتیبانی از نسخه‌های سایت که توکن را در بدنه یا هدر می‌فرستند
        data.token = data.token || bearerToken(req);
        const result = await addProduct(data, env);
        return reply(result, 201);
      }

      if (path.startsWith("/products/") && req.method === "DELETE") {
        const id = path.split("/").pop();
        return reply(await deleteProduct(id, bearerToken(req), env));
      }

      return reply({ error: "Not found" }, 404);
    } catch (error) {
      console.log("API ERROR:", error.message);
      const status = error.message === "Unauthorized" ? 401 : 500;
      return reply({
        error: error.message || "Server error"
      }, status);
    }
  }
};
