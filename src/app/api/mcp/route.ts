import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { isAuthorized, mcpEnabled } from "@/lib/mcp-auth";
import { createJorgtechMcpServer } from "@/lib/mcp-server";
import { clientIp, rateLimit } from "@/lib/rate-limit";

/** Pemanggilan tool bisa memakan waktu (Claude menulis jawaban panjang). */
export const maxDuration = 300;

/** Batas permintaan MCP per IP per menit. */
const MCP_RATE_LIMIT_PER_MIN = 60;

const rpcError = (status: number, code: number, message: string, headers?: Record<string, string>) =>
  Response.json({ jsonrpc: "2.0", error: { code, message }, id: null }, { status, headers });

/**
 * Server MCP lewat Streamable HTTP (stateless, balasan JSON).
 * Klien: Claude Code, Claude Desktop (lewat mcp-remote), Cursor, dan klien MCP lain.
 * Setiap permintaan wajib membawa `Authorization: Bearer <MCP_API_KEY>` (atau `X-API-Key`).
 */
async function handle(request: Request): Promise<Response> {
  if (!mcpEnabled()) {
    return rpcError(503, -32000, "MCP belum diaktifkan. Isi environment variable MCP_API_KEY di server, lalu deploy ulang.");
  }
  if (!isAuthorized(request)) {
    return rpcError(401, -32001, "Tidak diizinkan. Kirim header Authorization: Bearer <MCP_API_KEY>.", {
      "WWW-Authenticate": 'Bearer realm="Jorgtech MCP"',
    });
  }

  const limited = rateLimit(`mcp:${clientIp(request)}`, MCP_RATE_LIMIT_PER_MIN);
  if (!limited.ok) {
    return rpcError(429, -32002, `Terlalu banyak permintaan. Coba lagi dalam ${limited.retryAfter} detik.`, {
      "Retry-After": String(limited.retryAfter),
    });
  }

  const server = createJorgtechMcpServer();
  // Stateless: tanpa session id, dan balasan berupa JSON biasa (cocok untuk serverless).
  const transport = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
  try {
    await server.connect(transport);
    return await transport.handleRequest(request);
  } catch (error) {
    console.error("[api/mcp]", error);
    return rpcError(500, -32603, "Kesalahan internal server MCP.");
  } finally {
    // Balasan JSON sudah utuh, jadi aman menutup server dan transport per permintaan.
    void transport.close().catch(() => {});
    void server.close().catch(() => {});
  }
}

export const POST = handle;

// Server stateless tanpa aliran SSE server-ke-klien dan tanpa sesi: spesifikasi MCP mengizinkan 405 untuk GET dan DELETE.
// Tanpa ini, GET akan membuka aliran SSE yang menahan satu fungsi serverless selama maxDuration.
const methodNotAllowed = () => new Response(null, { status: 405, headers: { Allow: "POST" } });
export const GET = methodNotAllowed;
export const DELETE = methodNotAllowed;
