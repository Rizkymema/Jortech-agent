import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { configuredKeys, keyMatches } from "./mcp-auth";

/**
 * OAuth 2.1 untuk server MCP (dipakai Gemini, ChatGPT, Claude.ai, dan klien lain yang mewajibkan OAuth).
 *
 * Tanpa database: client_id, kode otorisasi, access token, dan refresh token semuanya berupa data bertanda
 * tangan HMAC. Kunci tanda tangannya diturunkan dari MCP_API_KEY (atau OAUTH_SECRET bila diisi),
 * jadi mengganti MCP_API_KEY otomatis mencabut semua token lama.
 *
 * Pemilik situs menyetujui koneksi di halaman izin dengan mengetik MCP_API_KEY miliknya.
 */

export const SCOPE = "mcp";
export const MANUAL_CLIENT_ID = "jorgtech";
const CODE_TTL = 5 * 60;
const ACCESS_TTL = 60 * 60;
const REFRESH_TTL = 90 * 24 * 60 * 60;

type Payload = Record<string, unknown> & { t: string; exp?: number };

function signingKey(): Buffer | null {
  const secret = process.env.OAUTH_SECRET?.trim() || configuredKeys().join(",");
  if (!secret) return null;
  return createHash("sha256").update(`jorgtech-oauth:${secret}`).digest();
}

const b64 = (buf: Buffer | string) => Buffer.from(buf).toString("base64url");

export function sign(payload: Payload): string {
  const key = signingKey();
  if (!key) throw new Error("OAuth nonaktif: MCP_API_KEY belum diisi.");
  const body = b64(JSON.stringify(payload));
  const mac = createHmac("sha256", key).update(body).digest();
  return `${body}.${b64(mac)}`;
}

export function verify<T extends Payload>(token: string, type: string): T | null {
  const key = signingKey();
  if (!key || typeof token !== "string") return null;
  const [body, mac, extra] = token.split(".");
  if (!body || !mac || extra !== undefined) return null;
  const expected = createHmac("sha256", key).update(body).digest();
  const given = Buffer.from(mac, "base64url");
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  try {
    const data = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as T;
    if (data.t !== type) return null;
    if (typeof data.exp === "number" && data.exp < now()) return null;
    return data;
  } catch {
    return null;
  }
}

const now = () => Math.floor(Date.now() / 1000);

/* ---------------- URL dasar & metadata ---------------- */

/** Origin publik situs (Vercel mengisi host asli di header). */
export function originOf(request: Request): string {
  const url = new URL(request.url);
  const host = request.headers.get("x-forwarded-host") ?? url.host;
  const proto = request.headers.get("x-forwarded-proto") ?? url.protocol.replace(":", "");
  return `${proto.split(",")[0].trim()}://${host.split(",")[0].trim()}`;
}

export const mcpResource = (origin: string) => `${origin}/api/mcp`;
export const resourceMetadataUrl = (origin: string) => `${origin}/.well-known/oauth-protected-resource/api/mcp`;

export function protectedResourceMetadata(origin: string) {
  return {
    resource: mcpResource(origin),
    authorization_servers: [origin],
    scopes_supported: [SCOPE],
    bearer_methods_supported: ["header"],
    resource_name: "Jorgtech MCP",
  };
}

export function authorizationServerMetadata(origin: string) {
  return {
    issuer: origin,
    authorization_endpoint: `${origin}/api/oauth/authorize`,
    token_endpoint: `${origin}/api/oauth/token`,
    registration_endpoint: `${origin}/api/oauth/register`,
    scopes_supported: [SCOPE],
    response_types_supported: ["code"],
    response_modes_supported: ["query"],
    grant_types_supported: ["authorization_code", "refresh_token"],
    code_challenge_methods_supported: ["S256"],
    token_endpoint_auth_methods_supported: ["none", "client_secret_post", "client_secret_basic"],
    client_id_metadata_document_supported: true,
    service_documentation: `${origin}/app/integrasi`,
  };
}

export const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Authorization, Content-Type, MCP-Protocol-Version",
  "Access-Control-Max-Age": "86400",
};

export const json = (data: unknown, status = 200, headers: Record<string, string> = {}) =>
  Response.json(data, { status, headers: { ...CORS, "Cache-Control": "no-store", ...headers } });

export const oauthError = (error: string, description: string, status = 400) =>
  json({ error, error_description: description }, status);

/* ---------------- Klien ---------------- */

type ClientPayload = Payload & { r: string[]; n?: string; c?: boolean };

export type Client = {
  id: string;
  name: string;
  redirectUris: string[] | "any";
  /** Klien rahasia wajib mengirim client_secret di endpoint token. */
  confidential: boolean;
};

/** Rahasia klien hasil pendaftaran dinamis (diturunkan dari client_id, tidak disimpan). */
export function clientSecretFor(clientId: string): string {
  const key = signingKey();
  if (!key) throw new Error("OAuth nonaktif.");
  return b64(createHmac("sha256", key).update(`secret:${clientId}`).digest());
}

export function validRedirectUri(uri: string): boolean {
  try {
    const u = new URL(uri);
    if (u.hash) return false;
    if (u.protocol === "https:") return true;
    if (u.protocol === "http:") return ["localhost", "127.0.0.1", "[::1]"].includes(u.hostname);
    // Skema aplikasi asli (mis. com.example.app:/callback) diizinkan untuk klien desktop/HP.
    return /^[a-z][a-z0-9+.-]*\.[a-z0-9+.-]+:$/i.test(u.protocol);
  } catch {
    return false;
  }
}

/** Pendaftaran dinamis (RFC 7591): client_id berisi daftar redirect_uri yang ditandatangani. */
export function registerClient(input: {
  redirect_uris?: unknown;
  client_name?: unknown;
  token_endpoint_auth_method?: unknown;
}) {
  const uris = Array.isArray(input.redirect_uris) ? input.redirect_uris.filter((u): u is string => typeof u === "string") : [];
  if (!uris.length || uris.length > 10 || !uris.every(validRedirectUri)) return null;
  const method = typeof input.token_endpoint_auth_method === "string" ? input.token_endpoint_auth_method : "none";
  const confidential = method === "client_secret_post" || method === "client_secret_basic";
  const name = typeof input.client_name === "string" ? input.client_name.slice(0, 80) : undefined;
  const clientId = sign({ t: "client", r: uris, ...(name ? { n: name } : {}), ...(confidential ? { c: true } : {}), iat: now() });
  return {
    client_id: clientId,
    client_id_issued_at: now(),
    redirect_uris: uris,
    ...(name ? { client_name: name } : {}),
    grant_types: ["authorization_code", "refresh_token"],
    response_types: ["code"],
    token_endpoint_auth_method: confidential ? method : "none",
    scope: SCOPE,
    ...(confidential ? { client_secret: clientSecretFor(clientId), client_secret_expires_at: 0 } : {}),
  };
}

/** Client ID Metadata Document: client_id berupa URL https yang berisi metadata klien. */
async function fetchClientMetadata(clientId: string): Promise<Client | null> {
  try {
    const url = new URL(clientId);
    if (url.protocol !== "https:" || url.pathname === "/") return null;
    const res = await fetch(url, { headers: { Accept: "application/json" }, signal: AbortSignal.timeout(5000), redirect: "error" });
    if (!res.ok) return null;
    const text = await res.text();
    if (text.length > 20_000) return null;
    const data = JSON.parse(text) as { client_id?: string; client_name?: string; redirect_uris?: unknown };
    if (data.client_id !== clientId || !Array.isArray(data.redirect_uris)) return null;
    const uris = data.redirect_uris.filter((u): u is string => typeof u === "string" && validRedirectUri(u));
    if (!uris.length) return null;
    return { id: clientId, name: data.client_name?.slice(0, 80) || url.hostname, redirectUris: uris, confidential: false };
  } catch {
    return null;
  }
}

export async function resolveClient(clientId: string): Promise<Client | null> {
  if (!clientId) return null;
  if (clientId === MANUAL_CLIENT_ID) {
    // Klien manual: client_secret = MCP_API_KEY, jadi redirect_uri boleh apa saja yang aman.
    return { id: clientId, name: "Klien OAuth manual", redirectUris: "any", confidential: true };
  }
  if (/^https:\/\//i.test(clientId)) return fetchClientMetadata(clientId);
  const data = verify<ClientPayload>(clientId, "client");
  if (!data) return null;
  return { id: clientId, name: data.n || "Aplikasi MCP", redirectUris: data.r, confidential: Boolean(data.c) };
}

export function redirectAllowed(client: Client, uri: string): boolean {
  if (!validRedirectUri(uri)) return false;
  return client.redirectUris === "any" || client.redirectUris.includes(uri);
}

/** Cek client_secret untuk klien rahasia. */
export function clientSecretValid(client: Client, secret: string): boolean {
  if (!client.confidential) return true;
  if (!secret) return false;
  if (client.id === MANUAL_CLIENT_ID) return keyMatches(secret);
  const expected = Buffer.from(clientSecretFor(client.id));
  const given = Buffer.from(secret);
  return expected.length === given.length && timingSafeEqual(expected, given);
}

/* ---------------- Kode & token ---------------- */

type CodePayload = Payload & { cid: string; ru: string; cc?: string; sc: string; aud?: string };
type TokenPayload = Payload & { cid: string; sc: string; aud?: string };

const cidHash = (clientId: string) => b64(createHash("sha256").update(clientId).digest()).slice(0, 22);

export function issueCode(input: { clientId: string; redirectUri: string; codeChallenge?: string; scope: string; resource?: string }) {
  return sign({
    t: "code",
    cid: cidHash(input.clientId),
    ru: input.redirectUri,
    ...(input.codeChallenge ? { cc: input.codeChallenge } : {}),
    sc: input.scope,
    ...(input.resource ? { aud: input.resource } : {}),
    exp: now() + CODE_TTL,
  });
}

export function readCode(code: string, clientId: string) {
  const data = verify<CodePayload>(code, "code");
  return data && data.cid === cidHash(clientId) ? data : null;
}

export function pkceValid(challenge: string | undefined, verifier: string): boolean {
  if (!challenge) return true;
  if (!/^[A-Za-z0-9._~-]{43,128}$/.test(verifier)) return false;
  return b64(createHash("sha256").update(verifier).digest()) === challenge;
}

export function issueTokens(clientId: string, scope: string, resource?: string) {
  const base = { cid: cidHash(clientId), sc: scope, ...(resource ? { aud: resource } : {}) };
  return {
    access_token: sign({ t: "access", ...base, exp: now() + ACCESS_TTL }),
    token_type: "Bearer",
    expires_in: ACCESS_TTL,
    refresh_token: sign({ t: "refresh", ...base, exp: now() + REFRESH_TTL }),
    scope,
  };
}

export function readRefreshToken(token: string, clientId: string) {
  const data = verify<TokenPayload>(token, "refresh");
  return data && data.cid === cidHash(clientId) ? data : null;
}

/** Access token valid untuk server MCP di origin ini? */
export function accessTokenValid(token: string, origin: string): boolean {
  const data = verify<TokenPayload>(token, "access");
  if (!data) return false;
  return !data.aud || data.aud.replace(/\/$/, "") === mcpResource(origin) || data.aud.replace(/\/$/, "") === origin;
}

/** Isi form (x-www-form-urlencoded) atau JSON sebagai peta string. */
export async function readParams(request: Request): Promise<Record<string, string>> {
  const type = request.headers.get("content-type") ?? "";
  try {
    if (type.includes("application/json")) {
      const data = (await request.json()) as Record<string, unknown>;
      return Object.fromEntries(Object.entries(data).map(([k, v]) => [k, typeof v === "string" ? v : String(v ?? "")]));
    }
    const form = new URLSearchParams(await request.text());
    return Object.fromEntries(form.entries());
  } catch {
    return {};
  }
}
