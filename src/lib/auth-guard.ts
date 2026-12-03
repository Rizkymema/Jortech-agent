import { cookies } from "next/headers";
import { SESSION_COOKIE, loginRequired, readSession } from "./session";

/** Untuk route API dashboard: true bila login dimatikan atau sesi admin valid. */
export async function signedIn(): Promise<boolean> {
  if (!loginRequired()) return true;
  return Boolean(await readSession((await cookies()).get(SESSION_COOKIE)?.value));
}

export const unauthorized = () => Response.json({ error: "Silakan masuk terlebih dahulu." }, { status: 401 });
