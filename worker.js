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
