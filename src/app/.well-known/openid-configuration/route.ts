import { connection } from "next/server";
import { CORS, authorizationServerMetadata, json, originOf } from "@/lib/oauth";

/** Sebagian klien mencari metadata di lokasi OpenID; isinya sama dengan metadata OAuth. */
export async function GET(request: Request) {
  await connection();
  return json(authorizationServerMetadata(originOf(request)));
}

export const OPTIONS = () => new Response(null, { status: 204, headers: CORS });
