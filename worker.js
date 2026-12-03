
const SITE_ORIGIN = "https://still-lake-f90d.arrrshiasaeidi.workers.dev";

const cors = {
  "Access-Control-Allow-Origin": SITE_ORIGIN,
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
  "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
  "Access-Control-Max-Age": "86400",
  "Vary": "Origin, Access-Control-Request-Method, Access-Control-Request-Headers"
};

const reply = (data, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: {
      ...cors,
      "Content-Type": "application/json"
    }
  });

async function digest(value) {
  const b = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(value)
  );

  return [...new Uint8Array(b)]
    .map(x => x.toString(16).padStart(2, "0"))
    .join("");
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const path = url.pathname;

    if (req.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: cors
      });
    }

    try {
      // دریافت محصولات
      if (path === "/products" && req.method === "GET") {
        const { results } = await env.DB
          .prepare(
            "SELECT id, name, category, description, image_data FROM products ORDER BY created_at DESC"
          )
          .all();

        return reply(results);
      }

      // ورود مدیریت
      if (path === "/login" && req.method === "POST") {
        const { password } = await req.json();

        if (!env.ADMIN_PASSWORD || password !== env.ADMIN_PASSWORD) {
          return reply({ error: "رمز اشتباه است" }, 401);
        }

        if (!env.TOKEN_SALT) {
          return reply({ error: "تنظیمات امنیتی انجام نشده" }, 503);
        }

        return reply({
          token: await digest(password + env.TOKEN_SALT)
        });
      }

      // ثبت محصول
      if (path === "/products" && req.method === "POST") {
        if (!env.ADMIN_PASSWORD || !env.TOKEN_SALT) {
          return reply({ error: "تنظیمات امنیتی انجام نشده" }, 503);
        }

        const data = await req.json();

        const expected = await digest(
          env.ADMIN_PASSWORD + env.TOKEN_SALT
        );

        if (data.token !== expected) {
          return reply({ error: "Unauthorized" }, 401);
        }

        if (!data.name || !data.image_data) {
          return reply({ error: "Missing data" }, 400);
        }

        const id = crypto.randomUUID();

        await env.DB
          .prepare(
            "INSERT INTO products(id, name, category, description, image_data) VALUES(?,?,?,?,?)"
          )
          .bind(
            id,
            data.name,
            data.category || "kids",
            data.description || "",
            data.image_data
          )
          .run();

        return reply({ id }, 201);
      }

      // حذف محصول
      if (path.startsWith("/products/") && req.method === "DELETE") {
        if (!env.ADMIN_PASSWORD || !env.TOKEN_SALT) {
          return reply({ error: "تنظیمات امنیتی انجام نشده" }, 503);
        }

        const token = req.headers
          .get("Authorization")
          ?.replace("Bearer ", "");

        const expected = await digest(
          env.ADMIN_PASSWORD + env.TOKEN_SALT
        );

        if (token !== expected) {
          return reply({ error: "Unauthorized" }, 401);
        }

        const id = path.split("/").pop();

        await env.DB
          .prepare("DELETE FROM products WHERE id = ?")
          .bind(id)
          .run();

        return reply({ ok: true });
      }

      return reply({ error: "Not found" }, 404);

    } catch (error) {
      console.log("API ERROR:", error.message);

      return reply({
        error: error.message || "Server error"
      }, 500);
    }
  }
};
