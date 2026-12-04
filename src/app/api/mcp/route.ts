import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { runWithChannel } from "@/lib/channel";
import { isAuthorized, mcpEnabled, tokenFrom } from "@/lib/mcp-auth";
import { CORS, accessTokenValid, originOf, resourceMetadataUrl } from "@/lib/oauth";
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
 * Setiap permintaan wajib membawa `Authorization: Bearer <MCP_API_KEY>` (atau `X-API-Key`), atau access token OAuth
 * untuk klien yang mewajibkan OAuth (Gemini, ChatGPT, Claude.ai).
 */
async function handle(request: Request): Promise<Response> {
  if (!mcpEnabled()) {
    return rpcError(503, -32000, "MCP belum diaktifkan. Isi environment variable MCP_API_KEY di server, lalu deploy ulang.");
  }
  const origin = originOf(request);
  if (!isAuthorized(request) && !accessTokenValid(tokenFrom(request), origin)) {
    // Header ini memberi tahu klien OAuth (Gemini, ChatGPT, Claude.ai) di mana menemukan server otorisasi.
    return rpcError(401, -32001, "Tidak diizinkan. Hubungkan lewat OAuth atau kirim header Authorization: Bearer <MCP_API_KEY>.", {
      ...CORS,
      "WWW-Authenticate": `Bearer realm="Jorgtech MCP", resource_metadata="${resourceMetadataUrl(origin)}", scope="mcp"`,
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

// Jalur ditentukan oleh jenis kredensial: endpoint ini hanya menerima kredensial MCP (kunci/OAuth), jadi selalu "mcp".
export const POST = (request: Request) => runWithChannel("mcp", () => handle(request));

// Server stateless tanpa aliran SSE server-ke-klien dan tanpa sesi: spesifikasi MCP mengizinkan 405 untuk GET dan DELETE.
// Tanpa ini, GET akan membuka aliran SSE yang menahan satu fungsi serverless selama maxDuration.
const methodNotAllowed = () => new Response(null, { status: 405, headers: { Allow: "POST" } });
export const GET = methodNotAllowed;
export const OPTIONS = () => new Response(null, { status: 204, headers: CORS });
export const DELETE = methodNotAllowed;
