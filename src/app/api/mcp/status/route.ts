import { connection } from "next/server";
import { mcpEnabled } from "@/lib/mcp-auth";

/**
 * Apakah server MCP aktif (MCP_API_KEY terisi)? Hanya mengembalikan true/false, tidak pernah kuncinya.
 * connection() membuatnya dibaca saat permintaan masuk, bukan beku saat build.
 */
export async function GET() {
  await connection();
  return Response.json({ enabled: mcpEnabled() }, { headers: { "Cache-Control": "no-store" } });
}
