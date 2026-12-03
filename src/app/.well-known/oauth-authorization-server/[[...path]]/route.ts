import { connection } from "next/server";
import { CORS, authorizationServerMetadata, json, originOf } from "@/lib/oauth";

/** RFC 8414: metadata server otorisasi. */
export async function GET(request: Request) {
  await connection();
  return json(authorizationServerMetadata(originOf(request)));
}

export const OPTIONS = () => new Response(null, { status: 204, headers: CORS });
