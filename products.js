
import { verifyToken } from "./auth.js";

// دریافت فهرست محصولات
export async function getProducts(env) {
  const { results } = await env.DB
    .prepare(
      "SELECT id, name, category, description, image_data FROM products ORDER BY created_at DESC"
    )
    .all();

  return results;
}

// ثبت محصول جدید
export async function addProduct(data, env) {
  if (!await verifyToken(data.token, env)) {
    throw new Error("Unauthorized");
  }

  if (!data.name || !data.image_data) {
    throw new Error("نام و عکس محصول الزامی است");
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

  return { id };
}

// حذف محصول
export async function deleteProduct(id, token, env) {
  if (!await verifyToken(token, env)) {
    throw new Error("Unauthorized");
  }

  await env.DB
    .prepare("DELETE FROM products WHERE id = ?")
    .bind(id)
    .run();

  return { ok: true };
}
