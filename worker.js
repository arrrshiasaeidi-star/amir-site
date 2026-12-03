import { createToken } from "./auth.js";
import { getProducts,addProduct,uploadProductImage,updateProduct,deleteProduct,createOrder,listOrders,setOrderStatus,getSettings,saveSettings } from "./products.js";

const cors={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"Content-Type, Authorization","Access-Control-Allow-Methods":"GET, POST, PUT, PATCH, DELETE, OPTIONS","Access-Control-Max-Age":"86400"};
function reply(data,status=200){return new Response(JSON.stringify(data),{status,headers:{...cors,"Content-Type":"application/json; charset=utf-8"}})}
function bearer(req){return req.headers.get("Authorization")?.replace(/^Bearer\s+/i,"")||""}
async function body(req){const d=await req.json();d.token=d.token||bearer(req);return d}
export default {async fetch(req,env){
 const path=new URL(req.url).pathname;
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers:cors});
 try{
  if(path==="/health"&&req.method==="GET")return reply({ok:true,service:"amir-api"});
  if(path.startsWith("/media/")&&req.method==="GET"){
   if(!env.IMAGES)return reply({error:"Image storage unavailable"},503);
   const key=decodeURIComponent(path.slice(7));
   if(!key||key.includes("/")||key.includes(".."))return reply({error:"Not found"},404);
   const object=await env.IMAGES.get(key);
   if(!object)return reply({error:"Not found"},404);
   const headers={...cors,"Content-Type":object.httpMetadata?.contentType||"application/octet-stream","Cache-Control":object.httpMetadata?.cacheControl||"public, max-age=86400","ETag":object.httpEtag};
   return new Response(object.body,{headers});
  }
  if(path==="/media"&&req.method==="POST")return reply(await uploadProductImage(await body(req),env,new URL(req.url).origin),201);
  if(path==="/products"&&req.method==="GET")return reply(await getProducts(env));
  if(path==="/settings"&&req.method==="GET")return reply(await getSettings(env));
  if(path==="/login"&&req.method==="POST"){const {password}=await req.json();const token=await createToken(password,env);if(!token)return reply({error:"رمز اشتباه است"},401);return reply({token});}
  if(path==="/products"&&req.method==="POST")return reply(await addProduct(await body(req),env),201);
  if(path.startsWith("/products/")&&req.method==="PUT")return reply(await updateProduct(path.split("/").pop(),await body(req),env));
  if(path.startsWith("/products/")&&req.method==="DELETE")return reply(await deleteProduct(path.split("/").pop(),bearer(req),env));
  if(path==="/orders"&&req.method==="POST")return reply(await createOrder(await req.json(),env),201);
  if(path==="/admin/orders"&&req.method==="GET")return reply(await listOrders(bearer(req),env));
  if(path.startsWith("/admin/orders/")&&req.method==="PATCH")return reply(await setOrderStatus(path.split("/").pop(),await body(req),env));
  if(path==="/admin/settings"&&req.method==="PUT")return reply(await saveSettings(await body(req),env));
  return reply({error:"Not found"},404);
 }catch(e){const status=e.message==="Unauthorized"?401:400;return reply({error:e.message||"Server error"},status);}
}};
