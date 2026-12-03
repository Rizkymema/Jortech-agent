import { mcpEnabled } from "@/lib/mcp-auth";
import { CORS, json, oauthError, registerClient } from "@/lib/oauth";
import { clientIp, rateLimit } from "@/lib/rate-limit";

/** RFC 7591: pendaftaran klien dinamis. Tidak menyimpan apa pun; client_id bertanda tangan. */
export async function POST(request: Request) {
  if (!mcpEnabled()) return oauthError("temporarily_unavailable", "MCP belum diaktifkan (MCP_API_KEY kosong).", 503);
  if (!rateLimit(`oauth-register:${clientIp(request)}`, 20).ok) return oauthError("slow_down", "Terlalu banyak pendaftaran.", 429);
  let body: Record<string, unknown> = {};
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return oauthError("invalid_client_metadata", "Body harus JSON.");
  }
  const client = registerClient(body);
  if (!client) return oauthError("invalid_redirect_uri", "redirect_uris wajib diisi dengan URL https (atau http://localhost).");
  return json(client, 201);
}

export const OPTIONS = () => new Response(null, { status: 204, headers: CORS });
