
async function digest(value) {
  const bytes = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(value)
  );

  return Array.from(new Uint8Array(bytes))
    .map(byte => byte.toString(16).padStart(2, "0"))
    .join("");
}

// ساخت توکن ورود مدیریت
export async function createToken(password, env) {
  if (!env.ADMIN_PASSWORD || !env.TOKEN_SALT) {
    throw new Error("تنظیمات امنیتی انجام نشده");
  }

  if (password !== env.ADMIN_PASSWORD) {
    return null;
  }

  return digest(password + env.TOKEN_SALT);
}

// بررسی اعتبار توکن
export async function verifyToken(token, env) {
  if (!env.ADMIN_PASSWORD || !env.TOKEN_SALT || !token) {
    return false;
  }

  const expected = await digest(
    env.ADMIN_PASSWORD + env.TOKEN_SALT
  );

  return token === expected;
}
