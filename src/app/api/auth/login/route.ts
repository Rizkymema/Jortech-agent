import { verifyLogin } from "@/lib/credentials";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { SESSION_DAYS, createSession, isSecure, loginRequired, sessionCookie } from "@/lib/session";

/** Login dashboard: cek username + kata sandi, lalu pasang cookie sesi HttpOnly. */
export async function POST(request: Request) {
  if (!loginRequired()) return Response.json({ ok: true, required: false });

  const limited = rateLimit(`login:${clientIp(request)}`, 10, 15 * 60_000);
  if (!limited.ok) {
    return Response.json({ error: `Terlalu banyak percobaan. Coba lagi dalam ${Math.ceil(limited.retryAfter / 60)} menit.` }, { status: 429 });
  }

  let body: { username?: unknown; password?: unknown } = {};
  try {
    body = (await request.json()) as typeof body;
  } catch {
    // body kosong
  }
  const username = typeof body.username === "string" ? body.username.trim() : "";
  const password = typeof body.password === "string" ? body.password : "";
  if (!username || !password || !(await verifyLogin(username, password))) {
    return Response.json({ error: "Username atau kata sandi salah." }, { status: 401 });
  }

  return Response.json(
    { ok: true, username },
    { headers: { "Set-Cookie": sessionCookie(await createSession(username), SESSION_DAYS * 86400, isSecure(request)), "Cache-Control": "no-store" } },
  );
}
