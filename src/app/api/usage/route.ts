import { cookies } from "next/headers";
import { storageReady } from "@/lib/credentials";
import { SESSION_COOKIE, loginRequired, readSession } from "@/lib/session";
import { monthOf, readUsage } from "@/lib/usage";

/** Pemakaian Claude bulan ini (atau ?bulan=YYYY-MM) dari catatan server. Khusus admin yang sudah masuk. */
export async function GET(request: Request) {
  if (loginRequired() && !(await readSession((await cookies()).get(SESSION_COOKIE)?.value))) {
    return Response.json({ error: "Silakan masuk terlebih dahulu." }, { status: 401 });
  }
  const requested = new URL(request.url).searchParams.get("bulan") ?? "";
  const month = /^\d{4}-\d{2}$/.test(requested) ? requested : monthOf(new Date());
  return Response.json(
    { enabled: storageReady(), usage: await readUsage(month) },
    { headers: { "Cache-Control": "no-store" } },
  );
}
