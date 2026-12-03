import { verifyToken } from "./auth.js";

const json = (value) => {
  try { return JSON.parse(value || "[]"); } catch { return []; }
};
const clean = (s, max = 500) => String(s ?? "").trim().slice(0, max);

export async function getProducts(env) {
  const { results } = await env.DB.prepare(
    "SELECT id,name,category,description,image_data,images,price,variants,active,created_at FROM products WHERE active=1 ORDER BY created_at DESC"
  ).all();
  return results.map(p => ({ ...p, images: json(p.images), variants: json(p.variants) }));
}
export async function uploadProductImage(data, env, origin) {
  if (!await verifyToken(data.token, env)) throw new Error("Unauthorized");
  if (!env.IMAGES) throw new Error("فضای ذخیره عکس هنوز فعال نشده است");
  const match = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(String(data.image || ""));
  if (!match) throw new Error("فرمت عکس معتبر نیست؛ عکس JPG، PNG یا WebP انتخاب کنید");
  const binary = atob(match[2]);
  if (binary.length > 5_000_000) throw new Error("حجم هر عکس نباید بیشتر از ۵ مگابایت باشد");
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  const key = crypto.randomUUID() + (match[1] === "image/png" ? ".png" : match[1] === "image/webp" ? ".webp" : ".jpg");
  await env.IMAGES.put(key, bytes, { httpMetadata: { contentType: match[1], cacheControl: "public, max-age=31536000, immutable" } });
  return { url: origin + "/media/" + key };
}

export async function addProduct(data, env) {
  if (!await verifyToken(data.token, env)) throw new Error("Unauthorized");
  const name = clean(data.name, 160);
  const price = Math.round(Number(data.price));
  if (!name || !Number.isFinite(price) || price < 0) throw new Error("نام و قیمت معتبر الزامی است");
  const id = crypto.randomUUID();
  const images = Array.isArray(data.images) ? data.images.slice(0, 6).map(x => clean(x, 1000)) : [];
  if (images.some(x => !x.startsWith("https://amir-api.arrrshiasaeidi.workers.dev/media/"))) throw new Error("آدرس یکی از عکس‌ها معتبر نیست");
  const image = images.length ? "" : clean(data.image_data, 1_700_000);
  const variants = Array.isArray(data.variants) ? data.variants.slice(0, 80) : [];
  await env.DB.prepare(
    "INSERT INTO products(id,name,category,description,image_data,images,price,variants,active) VALUES(?,?,?,?,?,?,?,?,1)"
  ).bind(id,name,clean(data.category,30),clean(data.description,1200),image,JSON.stringify(images.length?images:[image]),price,JSON.stringify(variants)).run();
  return { id };
}
export async function updateProduct(id, data, env) {
  if (!await verifyToken(data.token, env)) throw new Error("Unauthorized");
  const old = await env.DB.prepare("SELECT * FROM products WHERE id=?").bind(id).first();
  if (!old) throw new Error("محصول پیدا نشد");
  const name = clean(data.name ?? old.name,160);
  const price = Math.round(Number(data.price ?? old.price));
  if (!name || !Number.isFinite(price) || price < 0) throw new Error("نام یا قیمت نامعتبر است");
  const images = Array.isArray(data.images) ? data.images.slice(0,6) : json(old.images);
  const variants = Array.isArray(data.variants) ? data.variants.slice(0,80) : json(old.variants);
  await env.DB.prepare(
    "UPDATE products SET name=?,category=?,description=?,image_data=?,images=?,price=?,variants=?,active=? WHERE id=?"
  ).bind(name,clean(data.category ?? old.category,30),clean(data.description ?? old.description,1200),clean(data.image_data ?? old.image_data,3_800_000),JSON.stringify(images),price,JSON.stringify(variants),data.active===false?0:1,id).run();
  return { ok:true };
}
export async function deleteProduct(id, token, env) {
  if (!await verifyToken(token, env)) throw new Error("Unauthorized");
  await env.DB.prepare("UPDATE products SET active=0 WHERE id=?").bind(id).run();
  return { ok:true };
}
export async function createOrder(data, env) {
  const customer = data.customer || {};
  const name=clean(customer.name,120), phone=clean(customer.phone,30);
  const city=clean(customer.city,80), province=clean(customer.province,80);
  const address=clean(customer.address,500), postal=clean(customer.postal_code,20);
  if (!name || !phone || !city || !province || !address) throw new Error("لطفاً مشخصات و نشانی را کامل کنید");
  if (!Array.isArray(data.items) || !data.items.length || data.items.length>30) throw new Error("سبد خرید معتبر نیست");
  let total=0; const lines=[];
  for (const line of data.items) {
    const p=await env.DB.prepare("SELECT id,name,price,variants,image_data FROM products WHERE id=? AND active=1").bind(clean(line.product_id,80)).first();
    if (!p) throw new Error("یکی از محصولات دیگر موجود نیست");
    const variants=json(p.variants);
    const v=variants.find(x=>clean(x.color,80)===clean(line.color,80) && clean(x.size,40)===clean(line.size,40));
    const qty=Math.floor(Number(line.quantity));
    if (!v || !Number.isInteger(qty) || qty<1 || qty>99 || Number(v.stock)<qty) throw new Error("رنگ، سایز یا تعداد انتخابی موجود نیست");
    const unit=Math.round(Number(p.price)); total+=unit*qty;
    lines.push({product_id:p.id,name:p.name,color:v.color,size:v.size,quantity:qty,unit_price:unit,line_total:unit*qty,image_data:p.image_data});
  }
  const id="AM-"+Date.now().toString(36).toUpperCase()+"-"+crypto.randomUUID().slice(0,5).toUpperCase();
  await env.DB.prepare(
    "INSERT INTO orders(id,customer_name,phone,province,city,address,postal_code,items,total,status) VALUES(?,?,?,?,?,?,?,?,?,'awaiting_payment')"
  ).bind(id,name,phone,province,city,address,postal,JSON.stringify(lines),total).run();
  return { id,total,status:"awaiting_payment",customer:{name,phone,province,city,address,postal_code:postal},items:lines };
}
export async function listOrders(token, env) {
  if (!await verifyToken(token, env)) throw new Error("Unauthorized");
  const {results}=await env.DB.prepare("SELECT * FROM orders ORDER BY created_at DESC LIMIT 300").all();
  return results.map(o=>({...o,items:json(o.items)}));
}
export async function setOrderStatus(id,data,env) {
  if (!await verifyToken(data.token,env)) throw new Error("Unauthorized");
  const allowed=["awaiting_payment","receipt_sent","paid","preparing","shipped","cancelled"];
  if (!allowed.includes(data.status)) throw new Error("وضعیت نامعتبر است");
  await env.DB.prepare("UPDATE orders SET status=? WHERE id=?").bind(data.status,id).run();
  return {ok:true};
}
export async function getSettings(env) {
  const {results}=await env.DB.prepare("SELECT key,value FROM settings").all();
  return Object.fromEntries(results.map(x=>[x.key,x.value]));
}
export async function saveSettings(data,env) {
  if (!await verifyToken(data.token,env)) throw new Error("Unauthorized");
  const allowed=["card_holder","card_number","whatsapp_number","shipping_note"];
  for (const key of allowed) if (key in data) {
    await env.DB.prepare("INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind(key,clean(data[key],250)).run();
  }
  return {ok:true};
}
