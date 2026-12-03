
const SITE_ORIGIN = "https://still-lake-f90d.arrrshiasaeidi.workers.dev";

const cors = {
  "Access-Control-Allow-Origin": SITE_ORIGIN,
  "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization",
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
  const bytes = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(value)
  );

  return [...new Uint8Array(bytes)]
    .map(x => x.toString(16).padStart(2, "0"))
    .join("");
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const path = url.pathname;

    // پاسخ به درخواست اولیه مرورگر
    if (req.method === "OPTIONS") {
      console.log("OPTIONS REQUEST", {
        origin: req.headers.get("Origin"),
        method: req.headers.get("Access-Control-Request-Method"),
        headers: req.headers.get("Access-Control-Request-Headers")
      });

      return new Response(null, {
        status: 200,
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

        return reply({
          token: await digest(password + env.TOKEN_SALT)
        });
      }

      // ثبت یا حذف محصول
      if (
        (path === "/products" && req.method === "POST") ||
        (path.startsWith("/products/") && req.method === "DELETE")
      ) {
        if (!env.ADMIN_PASSWORD || !env.TOKEN_SALT) {
          return reply(
            { error: "تنظیمات امنیتی انجام نشده" },
            503
          );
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

        // ثبت محصول
        if (req.method === "POST") {
          const data = await req.json();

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

          console.log("PRODUCT SAVED", id);

          return reply({ id }, 201);
        }

        // حذف محصول
        const id = path.split("/").pop();

        await env.DB
          .prepare("DELETE FROM products WHERE id = ?")
          .bind(id)
          .run();

        return reply({ ok: true });
      }

      return reply({ error: "Not found" }, 404);

    } catch (error) {
      console.log("API ERROR", error.message);

      return reply({
        error: "Server error"
      }, 500);
    }
  }
};
