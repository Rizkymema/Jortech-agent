import { createHash, timingSafeEqual } from "node:crypto";

/**
 * Kunci akses MCP dibaca dari environment server: MCP_API_KEY (boleh beberapa, dipisah koma).
 * Tanpa kunci, endpoint MCP nonaktif; ia memakai kuota Claude milik server, jadi tidak boleh terbuka.
 */
function configuredKeys(): string[] {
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

/** Kunci dari header `Authorization: Bearer <kunci>` atau `X-API-Key: <kunci>`. */
function tokenFrom(request: Request): string {
  const auth = request.headers.get("authorization") ?? "";
  if (/^bearer\s+/i.test(auth)) return auth.replace(/^bearer\s+/i, "").trim();
  return (request.headers.get("x-api-key") ?? "").trim();
}

export function isAuthorized(request: Request): boolean {
  const token = tokenFrom(request);
  if (!token) return false;
  // Periksa semua kunci (tanpa berhenti di yang cocok pertama) agar waktu tidak membocorkan urutan.
  return configuredKeys().map((k) => matches(k, token)).some(Boolean);
}
