import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { createJorgtechMcpServer } from "@/lib/mcp-server";

/** Klien MCP yang tersambung langsung (in-memory) ke server Jorgtech. */
export async function connectMcp() {
  const server = createJorgtechMcpServer();
  const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
  const client = new Client({ name: "tes", version: "1.0.0" });
  await Promise.all([server.connect(serverSide), client.connect(clientSide)]);
  return { client, close: () => Promise.all([client.close(), server.close()]) };
}

/** Argumen minimal yang valid untuk setiap tool. */
export const SAMPLE_ARGS: Record<string, Record<string, unknown>> = {
  jorgtech_server_info: {},
  jorgtech_list_agents: { query: "iklan" },
  jorgtech_kerjakan: { tugas: "buatkan landing page kelas online" },
  jorgtech_ask_agent: { agent: "gading", message: "video motion graphics 15 detik" },
  jorgtech_list_tools: {},
  jorgtech_run_tool: { tool: "caption", inputs: { produk: "Sambal roa", gaya: "Santai" } },
  jorgtech_campaign: { product: "Sambal roa botol" },
  jorgtech_storyboard: { logline: "Kopi pagi mengubah hari" },
  jorgtech_project_list: {},
  jorgtech_project_create: { name: "Uji" },
  jorgtech_save_result: { project: "Uji", title: "Hasil", fileName: "hasil.md", content: "# Hasil" },
  jorgtech_project_detail: { proyek: "Uji" },
  jorgtech_project_update: { proyek: "Uji", nada: "santai" },
  jorgtech_project_asset: { proyek: "Uji", aset: "logo" },
  jorgtech_get_skill: { nama: "copywriting" },
  jorgtech_render_kit: { bagian: "kontrak" },
  jorgtech_media_kit: { jenis: "video" },
  jorgtech_team_plan: { tugas: "video iklan webinar 30 detik 9:16" },
  jorgtech_task_create: { proyek: "Uji", judul: "Naskah iklan" },
  jorgtech_task_list: { proyek: "Uji" },
  jorgtech_task_move: { tugas_id: "task_tidak_ada", status: "proses" },
};

export const HEADER_RE =
  /^channel: mcp \| biaya_jorgtech: 0 \| versi_server: [\d.]+ \| versi_brief: [\w.-]+ \| agen_id: ([\w-]+) \| tool_tersedia: \[([a-z_, ]+)\]\n\n/;

/** Bentuk aliran Claude palsu: event teks + finalMessage. */
export function fakeClaudeStream(opts: { texts?: string[]; stop?: string; input?: number; output?: number; failAfter?: number }) {
  const texts = opts.texts ?? [];
  return {
    async *[Symbol.asyncIterator]() {
      yield { type: "message_start" };
      for (let i = 0; i < texts.length; i++) {
        if (opts.failAfter !== undefined && i >= opts.failAfter) throw new Error("aliran putus");
        yield { type: "content_block_delta", delta: { type: "text_delta", text: texts[i] } };
      }
      if (opts.failAfter !== undefined && opts.failAfter >= texts.length) throw new Error("aliran putus");
    },
    finalMessage: async () => ({
      model: "claude-opus-5-5",
      stop_reason: opts.stop ?? "end_turn",
      usage: { input_tokens: opts.input ?? 1000, output_tokens: opts.output ?? 500 },
    }),
  };
}

/** Vercel Blob tiruan di memori (put/get/del + ETag) untuk tes penyimpanan. */
export function memoryBlob(actual: Record<string, unknown>) {
  const store = new Map<string, { body: Buffer; etag: string; type: string }>();
  let n = 0;
  const key = (p: string) => p.replace(/^https?:\/\/[^/]+\//, "");
  return {
    ...actual,
    __store: store,
    get: async (p: string) => {
      const item = store.get(key(p));
      if (!item) return null;
      return { statusCode: 200, stream: new Blob([new Uint8Array(item.body)]).stream(), blob: { etag: item.etag, contentType: item.type } };
    },
    put: async (p: string, body: string | Buffer, opts: { ifMatch?: string; allowOverwrite?: boolean; contentType?: string } = {}) => {
      const k = key(p);
      const existing = store.get(k);
      const Precondition = actual.BlobPreconditionFailedError as new () => Error;
      if (opts.ifMatch && existing?.etag !== opts.ifMatch) throw new Precondition();
      if (existing && !opts.ifMatch && !opts.allowOverwrite) throw new Error("This blob already exists");
      const etag = `"e${++n}"`;
      store.set(k, { body: Buffer.isBuffer(body) ? body : Buffer.from(body), etag, type: opts.contentType ?? "application/octet-stream" });
      return { url: `https://blob.test/${k}`, pathname: k, etag };
    },
    del: async (paths: string | string[]) => {
      for (const p of ([] as string[]).concat(paths)) store.delete(key(p));
    },
    head: async (p: string) => {
      const item = store.get(key(p));
      if (!item) throw new (actual.BlobNotFoundError as new () => Error)();
      return { size: item.body.length, contentType: item.type, pathname: key(p) };
    },
    issueSignedToken: async (opts: Record<string, unknown>) => {
      signedTokens.push(opts);
      return { delegationToken: "dt", clientSigningToken: "cs", validUntil: Number(opts.validUntil ?? Date.now() + 3600_000) };
    },
    presignUrl: async (_t: unknown, opts: { operation: string; pathname: string }) => ({
      presignedUrl: `https://blob.test/presigned/${opts.operation}/${opts.pathname}?vercel-blob-signature=x`,
    }),
  };
}

/** Opsi issueSignedToken yang diminta selama tes (untuk memeriksa cakupan izin). */
export const signedTokens: Record<string, unknown>[] = [];
