/**
 * Sesi login dashboard: cookie HttpOnly bertanda tangan HMAC (Web Crypto, jalan di proxy maupun route).
 * Kredensialnya sendiri ada di lib/credentials (hanya server, tidak dipakai proxy).
 *
 * Login aktif secara bawaan; set DASHBOARD_LOGIN=off untuk membuka dashboard tanpa login.
 * Mengganti AUTH_SECRET (atau MCP_API_KEY bila AUTH_SECRET kosong) mengeluarkan semua sesi.
 */

export const SESSION_COOKIE = "jt_session";
export const SESSION_DAYS = 30;

type Session = { u: string; exp: number };

export function loginRequired(): boolean {
  return process.env.DASHBOARD_LOGIN?.trim().toLowerCase() !== "off";
}

const enc = new TextEncoder();

function b64url(bytes: ArrayBuffer | Uint8Array): string {
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let bin = "";
  for (const b of arr) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromB64url(text: string): Uint8Array {
  const bin = atob(text.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

async function hmacKey(): Promise<CryptoKey> {
  // Rahasia server yang tidak ada di repo. Tanpa satu pun (mis. lokal tanpa .env), pakai cadangan tetap.
  const secret =
    process.env.AUTH_SECRET?.trim() ||
    process.env.MCP_API_KEY?.trim() ||
    process.env.ANTHROPIC_API_KEY?.trim() ||
    `${process.env.DASHBOARD_USERNAME ?? ""}\u0000${process.env.DASHBOARD_PASSWORD ?? ""}\u0000jorgtech-dev`;
  const raw = await crypto.subtle.digest("SHA-256", enc.encode(`jorgtech-session:${secret}`));
  return crypto.subtle.importKey("raw", raw, { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}

export async function createSession(username: string): Promise<string> {
  const body = b64url(enc.encode(JSON.stringify({ u: username, exp: Math.floor(Date.now() / 1000) + SESSION_DAYS * 86400 } satisfies Session)));
  const sig = await crypto.subtle.sign("HMAC", await hmacKey(), enc.encode(body));
  return `${body}.${b64url(sig)}`;
}

export async function readSession(token: string | undefined): Promise<Session | null> {
  if (!token) return null;
  const [body, sig, extra] = token.split(".");
  if (!body || !sig || extra !== undefined) return null;
  try {
    const ok = await crypto.subtle.verify("HMAC", await hmacKey(), fromB64url(sig) as BufferSource, enc.encode(body));
    if (!ok) return null;
    const data = JSON.parse(new TextDecoder().decode(fromB64url(body))) as Session;
    if (typeof data.u !== "string" || typeof data.exp !== "number" || data.exp < Date.now() / 1000) return null;
    return data;
  } catch {
    return null;
  }
}

export function sessionCookie(value: string, maxAge: number, secure: boolean) {
  return [`${SESSION_COOKIE}=${value}`, "Path=/", "HttpOnly", "SameSite=Lax", `Max-Age=${maxAge}`, ...(secure ? ["Secure"] : [])].join("; ");
}

export function isSecure(request: Request) {
  return new URL(request.url).protocol === "https:" || request.headers.get("x-forwarded-proto") === "https";
}
