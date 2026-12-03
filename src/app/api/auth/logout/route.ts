import { isSecure, sessionCookie } from "@/lib/session";

export async function POST(request: Request) {
  return Response.json({ ok: true }, { headers: { "Set-Cookie": sessionCookie("", 0, isSecure(request)), "Cache-Control": "no-store" } });
}
