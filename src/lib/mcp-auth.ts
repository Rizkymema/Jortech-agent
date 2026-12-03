import { createHash, timingSafeEqual } from "node:crypto";

/**
 * Kunci akses MCP dibaca dari environment server: MCP_API_KEY (boleh beberapa, dipisah koma).
 * Tanpa kunci, endpoint MCP nonaktif; ia memakai kuota Claude milik server, jadi tidak boleh terbuka.
 * Klien yang mewajibkan OAuth (Gemini, ChatGPT, Claude.ai) memakai access token dari lib/oauth.
 */
export function configuredKeys(): string[] {
  return (process.env.MCP_API_KEY ?? "")
    .split(",")
    .map((k) => k.trim())
    .filter(Boolean);
}

export function mcpEnabled(): boolean {
  return configuredKeys().length > 0;
}

const digest = (value: string) => createHash("sha256").update(value).digest();

/** Cocokkan kunci tanpa bocor lewat waktu eksekusi (bandingkan digest, bukan teks asli). */
function matches(expected: string, given: string): boolean {
  return timingSafeEqual(digest(expected), digest(given));
}

/** Apakah `given` sama dengan salah satu MCP_API_KEY? */
export function keyMatches(given: string): boolean {
  if (!given) return false;
  // Periksa semua kunci (tanpa berhenti di yang cocok pertama) agar waktu tidak membocorkan urutan.
  return configuredKeys().map((k) => matches(k, given)).some(Boolean);
}

/** Kunci dari header `Authorization: Bearer <kunci>` atau `X-API-Key: <kunci>`. */
export function tokenFrom(request: Request): string {
  const auth = request.headers.get("authorization") ?? "";
  if (/^bearer\s+/i.test(auth)) return auth.replace(/^bearer\s+/i, "").trim();
  return (request.headers.get("x-api-key") ?? "").trim();
}

export function isAuthorized(request: Request): boolean {
  return keyMatches(tokenFrom(request));
}
