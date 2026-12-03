import { mcpEnabled } from "@/lib/mcp-auth";
import {
  CORS,
  clientSecretValid,
  issueTokens,
  json,
  oauthError,
  pkceValid,
  readCode,
  readParams,
  readRefreshToken,
  resolveClient,
} from "@/lib/oauth";
import { clientIp, rateLimit } from "@/lib/rate-limit";

/** Kredensial klien dari header Basic (client_secret_basic) atau body (client_secret_post / none). */
function clientCredentials(request: Request, params: Record<string, string>) {
  const auth = request.headers.get("authorization") ?? "";
  if (/^basic\s+/i.test(auth)) {
    try {
      const raw = Buffer.from(auth.replace(/^basic\s+/i, ""), "base64").toString("utf8");
      const i = raw.indexOf(":");
      if (i > 0) return { id: decodeURIComponent(raw.slice(0, i)), secret: decodeURIComponent(raw.slice(i + 1)) };
    } catch {
      // abaikan, jatuh ke body
    }
  }
  return { id: params.client_id ?? "", secret: params.client_secret ?? "" };
}

export async function POST(request: Request) {
  if (!mcpEnabled()) return oauthError("temporarily_unavailable", "MCP belum diaktifkan.", 503);
  if (!rateLimit(`oauth-token:${clientIp(request)}`, 30).ok) return oauthError("slow_down", "Terlalu banyak permintaan.", 429);

  const params = await readParams(request);
  const cred = clientCredentials(request, params);
  const client = await resolveClient(cred.id);
  if (!client) return oauthError("invalid_client", "client_id tidak dikenal.", 401);
  if (!clientSecretValid(client, cred.secret)) return oauthError("invalid_client", "client_secret salah.", 401);

  if (params.grant_type === "authorization_code") {
    const code = readCode(params.code ?? "", client.id);
    if (!code) return oauthError("invalid_grant", "Kode otorisasi tidak valid atau kedaluwarsa.");
    if (params.redirect_uri && params.redirect_uri !== code.ru) return oauthError("invalid_grant", "redirect_uri tidak cocok.");
    if (!pkceValid(code.cc, params.code_verifier ?? "")) return oauthError("invalid_grant", "code_verifier salah.");
    return json(issueTokens(client.id, code.sc, code.aud));
  }

  if (params.grant_type === "refresh_token") {
    const token = readRefreshToken(params.refresh_token ?? "", client.id);
    if (!token) return oauthError("invalid_grant", "Refresh token tidak valid atau kedaluwarsa.");
    return json(issueTokens(client.id, token.sc, token.aud));
  }

  return oauthError("unsupported_grant_type", "Gunakan authorization_code atau refresh_token.");
}

export const OPTIONS = () => new Response(null, { status: 204, headers: CORS });
