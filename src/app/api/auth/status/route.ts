import { cookies } from "next/headers";
import { currentCredentials, storageReady } from "@/lib/credentials";
import { SESSION_COOKIE, loginRequired, readSession } from "@/lib/session";

/** Status login. Detail akun (sumber kredensial) hanya untuk yang sudah masuk; kredensial tidak pernah dikirim. */
export async function GET() {
  const session = await readSession((await cookies()).get(SESSION_COOKIE)?.value);
  const base = { required: loginRequired(), signedIn: Boolean(session), username: session?.u ?? null };
  if (!session) return Response.json(base, { headers: { "Cache-Control": "no-store" } });
  const current = await currentCredentials();
  return Response.json(
    { ...base, source: current.source, canChange: storageReady() },
    { headers: { "Cache-Control": "no-store" } },
  );
}
