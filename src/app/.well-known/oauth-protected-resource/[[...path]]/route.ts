import { connection } from "next/server";
import { CORS, json, originOf, protectedResourceMetadata } from "@/lib/oauth";

/** RFC 9728: metadata resource MCP (/.well-known/oauth-protected-resource[/api/mcp]). */
export async function GET(request: Request) {
  await connection();
  return json(protectedResourceMetadata(originOf(request)));
}

export const OPTIONS = () => new Response(null, { status: 204, headers: CORS });
