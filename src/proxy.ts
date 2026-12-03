import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE, loginRequired, readSession } from "@/lib/session";

/**
 * Pintu login dashboard sementara. Aktif hanya bila DASHBOARD_USERNAME dan DASHBOARD_PASSWORD terisi.
 * Halaman dashboard dan chat diarahkan ke /masuk; API yang memakai kuota Claude menjawab 401.
 * /api/mcp tidak lewat sini: ia punya kunci/OAuth sendiri.
 */
export async function proxy(request: NextRequest) {
  if (!loginRequired()) return NextResponse.next();
  if (await readSession(request.cookies.get(SESSION_COOKIE)?.value)) return NextResponse.next();

  const { pathname, search } = request.nextUrl;
  if (pathname.startsWith("/api/")) {
    return NextResponse.json({ error: "Silakan masuk ke dashboard terlebih dahulu." }, { status: 401 });
  }
  const url = new URL("/masuk", request.url);
  url.searchParams.set("lanjut", `${pathname}${search}`);
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ["/app/:path*", "/chat/:path*", "/api/generate", "/api/usage", "/api/projects/:path*"],
};
