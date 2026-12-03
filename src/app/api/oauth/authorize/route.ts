import { connection } from "next/server";
import { keyMatches, mcpEnabled } from "@/lib/mcp-auth";
import { SCOPE, issueCode, originOf, readParams, redirectAllowed, resolveClient, type Client } from "@/lib/oauth";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { site } from "@/lib/site";

/**
 * Endpoint otorisasi OAuth. GET menampilkan halaman izin; pemilik situs mengetik MCP_API_KEY
 * untuk menyetujui. POST memproses keputusan lalu mengarahkan kembali ke aplikasi dengan kode.
 */

const FIELDS = ["response_type", "client_id", "redirect_uri", "state", "scope", "code_challenge", "code_challenge_method", "resource"] as const;
type Params = Partial<Record<(typeof FIELDS)[number], string>>;

type Checked =
  | { ok: true; client: Client; redirectUri: string; params: Params }
  | { ok: false; fatal: true; message: string }
  | { ok: false; fatal: false; redirect: string };

function withQuery(uri: string, query: Record<string, string | undefined>) {
  const url = new URL(uri);
  for (const [k, v] of Object.entries(query)) if (v) url.searchParams.set(k, v);
  return url.toString();
}

async function check(params: Params, origin: string): Promise<Checked> {
  if (!mcpEnabled()) return { ok: false, fatal: true, message: "Server MCP belum diaktifkan. Isi MCP_API_KEY di environment server." };
  const client = await resolveClient(params.client_id ?? "");
  if (!client) return { ok: false, fatal: true, message: "Aplikasi (client_id) tidak dikenal. Hubungkan ulang dari aplikasimu." };

  let redirectUri = params.redirect_uri ?? "";
  if (!redirectUri && Array.isArray(client.redirectUris) && client.redirectUris.length === 1) redirectUri = client.redirectUris[0];
  if (!redirectAllowed(client, redirectUri)) return { ok: false, fatal: true, message: "Alamat kembali (redirect_uri) tidak terdaftar untuk aplikasi ini." };

  const fail = (error: string, description: string) => ({
    ok: false as const,
    fatal: false as const,
    redirect: withQuery(redirectUri, { error, error_description: description, state: params.state, iss: origin }),
  });
  if (params.response_type !== "code") return fail("unsupported_response_type", "Hanya response_type=code.");
  if (params.code_challenge && (params.code_challenge_method ?? "S256") !== "S256") return fail("invalid_request", "Hanya PKCE S256.");
  if (!params.code_challenge && !client.confidential) return fail("invalid_request", "code_challenge (PKCE) wajib.");
  return { ok: true, client, redirectUri, params };
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const PAGE_HEADERS = {
  "Content-Type": "text/html; charset=utf-8",
  "Cache-Control": "no-store",
  "X-Frame-Options": "DENY",
  "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'",
  "Referrer-Policy": "no-referrer",
};

function page(body: string, status = 200) {
  return new Response(
    `<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Izinkan akses · ${esc(site.name)}</title>
<style>
*{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;padding:20px;background:#05070b;color:#e5e7eb;font:15px/1.55 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
.card{width:100%;max-width:440px;border:1px solid rgba(255,255,255,.09);background:rgba(255,255,255,.03);border-radius:20px;padding:28px}
.brand{display:flex;align-items:center;gap:10px;color:#fff;font-weight:600;margin-bottom:22px}.dot{width:28px;height:28px;border-radius:9px;background:linear-gradient(135deg,#ff8a1f,#ff3d7f)}
h1{font-size:20px;font-weight:500;color:#fff;margin:0 0 8px}p{margin:0 0 14px;color:#9ca3af}
.app{border:1px solid rgba(255,255,255,.08);border-radius:14px;padding:12px 14px;margin:16px 0;background:rgba(255,255,255,.02)}
.app b{color:#fff;display:block;word-break:break-word}.app span{font-size:13px;color:#9ca3af;word-break:break-all}
ul{margin:0 0 18px;padding-left:18px;color:#cbd5e1;font-size:14px}label{display:block;font-size:13px;color:#cbd5e1;margin-bottom:6px}
input[type=password]{width:100%;padding:11px 12px;border-radius:12px;border:1px solid rgba(255,255,255,.14);background:rgba(0,0,0,.4);color:#fff;font-size:15px;outline:none}
input[type=password]:focus{border-color:#7cc4ff}.row{display:flex;gap:10px;margin-top:18px}
button{flex:1;padding:11px 14px;border-radius:12px;border:0;font-size:15px;cursor:pointer}.yes{background:#fff;color:#000;font-weight:600}.no{background:rgba(255,255,255,.06);color:#e5e7eb}
.err{border:1px solid rgba(248,113,113,.35);background:rgba(248,113,113,.1);color:#fecaca;border-radius:12px;padding:10px 12px;font-size:14px;margin-bottom:14px}
small{display:block;margin-top:16px;color:#6b7280;font-size:12.5px}
</style></head><body><main class="card"><div class="brand"><span class="dot"></span>${esc(site.name)} MCP</div>${body}</main></body></html>`,
    { status, headers: PAGE_HEADERS },
  );
}

function consent(c: Extract<Checked, { ok: true }>, error?: string) {
  const host = (() => {
    try {
      return new URL(c.redirectUri).host || c.redirectUri;
    } catch {
      return c.redirectUri;
    }
  })();
  const hidden = FIELDS.map((f) => (f === "redirect_uri" ? c.redirectUri : c.params[f]))
    .map((v, i) => (v ? `<input type="hidden" name="${FIELDS[i]}" value="${esc(v)}">` : ""))
    .join("");
  return page(
    `<h1>Izinkan aplikasi memakai tim AI-mu?</h1>
<p>Sebuah aplikasi ingin terhubung ke server MCP ${esc(site.name)}.</p>
<div class="app"><b>${esc(c.client.name)}</b><span>Kembali ke: ${esc(host)}</span></div>
<ul><li>Memanggil agen dan tool ${esc(site.name)}</li><li>Memakai kuota Claude milik server ini</li></ul>
${error ? `<div class="err">${esc(error)}</div>` : ""}
<form method="post" action="/api/oauth/authorize" autocomplete="off">${hidden}
<label for="key">Kunci akses MCP (MCP_API_KEY)</label>
<input id="key" name="key" type="password" autofocus>
<div class="row"><button class="no" name="decision" value="deny">Tolak</button><button class="yes" name="decision" value="allow">Izinkan</button></div>
</form>
<small>Hanya pemilik situs yang tahu kunci ini (diisi di Environment Variables Vercel). Ganti MCP_API_KEY untuk mencabut semua koneksi.</small>`,
    error ? 401 : 200,
  );
}

const pick = (source: Record<string, string>): Params =>
  Object.fromEntries(FIELDS.map((f) => [f, source[f]]).filter(([, v]) => v)) as Params;

export async function GET(request: Request) {
  await connection();
  const origin = originOf(request);
  const params = pick(Object.fromEntries(new URL(request.url).searchParams.entries()));
  const c = await check(params, origin);
  if (!c.ok) return c.fatal ? page(`<h1>Tidak bisa menghubungkan</h1><p>${esc(c.message)}</p>`, 400) : Response.redirect(c.redirect, 302);
  return consent(c);
}

export async function POST(request: Request) {
  const origin = originOf(request);
  const form = await readParams(request);
  const c = await check(pick(form), origin);
  if (!c.ok) return c.fatal ? page(`<h1>Tidak bisa menghubungkan</h1><p>${esc(c.message)}</p>`, 400) : Response.redirect(c.redirect, 303);

  if (form.decision !== "allow") {
    return Response.redirect(withQuery(c.redirectUri, { error: "access_denied", error_description: "Pengguna menolak akses.", state: c.params.state, iss: origin }), 303);
  }
  // Batasi tebakan kunci per IP.
  const limited = rateLimit(`oauth-key:${clientIp(request)}`, 8, 15 * 60_000);
  if (!limited.ok) return consent(c, `Terlalu banyak percobaan. Coba lagi dalam ${Math.ceil(limited.retryAfter / 60)} menit.`);
  if (!keyMatches((form.key ?? "").trim())) return consent(c, "Kunci akses salah.");

  const code = issueCode({
    clientId: c.client.id,
    redirectUri: c.redirectUri,
    codeChallenge: c.params.code_challenge,
    scope: SCOPE,
    resource: c.params.resource,
  });
  return Response.redirect(withQuery(c.redirectUri, { code, state: c.params.state, iss: origin }), 303);
}
