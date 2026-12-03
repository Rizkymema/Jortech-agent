import { cookies } from "next/headers";
import { saveCredentials, storageReady, verifyLogin, currentCredentials } from "@/lib/credentials";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { SESSION_COOKIE, SESSION_DAYS, createSession, isSecure, readSession, sessionCookie } from "@/lib/session";

/** Ganti username + kata sandi admin (wajib sudah masuk dan tahu kata sandi lama). */
export async function POST(request: Request) {
  const session = await readSession((await cookies()).get(SESSION_COOKIE)?.value);
  if (!session) return Response.json({ error: "Silakan masuk terlebih dahulu." }, { status: 401 });
  if (!rateLimit(`password:${clientIp(request)}`, 8, 15 * 60_000).ok) {
    return Response.json({ error: "Terlalu banyak percobaan. Coba lagi nanti." }, { status: 429 });
  }
  if (!storageReady()) {
    return Response.json(
      { error: "Penyimpanan belum terhubung. Di Vercel buka Storage → Create → Blob, hubungkan ke project ini, lalu deploy ulang." },
      { status: 501 },
    );
  }

  let body: { currentPassword?: unknown; username?: unknown; newPassword?: unknown } = {};
  try {
    body = (await request.json()) as typeof body;
  } catch {
    // body kosong
  }
  const currentPassword = typeof body.currentPassword === "string" ? body.currentPassword : "";
  const newPassword = typeof body.newPassword === "string" ? body.newPassword : "";
  const current = await currentCredentials();
  const username = typeof body.username === "string" && body.username.trim() ? body.username.trim() : current.username;

  if (!(await verifyLogin(current.username, currentPassword))) return Response.json({ error: "Kata sandi lama salah." }, { status: 403 });
  if (!/^[A-Za-z0-9._@-]{3,40}$/.test(username)) return Response.json({ error: "Username 3–40 karakter: huruf, angka, titik, garis, @." }, { status: 400 });
  if (newPassword.length < 10) return Response.json({ error: "Kata sandi baru minimal 10 karakter." }, { status: 400 });

  try {
    await saveCredentials(username, newPassword);
  } catch (error) {
    console.error("[auth/password]", error);
    return Response.json({ error: "Gagal menyimpan ke Vercel Blob. Cek koneksi Blob store di Vercel." }, { status: 500 });
  }
  return Response.json(
    { ok: true, username },
    { headers: { "Set-Cookie": sessionCookie(await createSession(username), SESSION_DAYS * 86400, isSecure(request)), "Cache-Control": "no-store" } },
  );
}
