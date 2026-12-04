import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

// Bila jalur MCP menyentuh API model AI atau ledger, tes ini harus gagal.
const anthropicConstructed = vi.fn();
vi.mock("@anthropic-ai/sdk", () => {
  class FakeAnthropic {
    constructor() {
      anthropicConstructed();
      throw new Error("API model AI dipanggil dari jalur MCP");
    }
  }
  return { default: FakeAnthropic };
});
const ledgerWrites = vi.fn();
vi.mock("@/lib/usage", async (orig) => ({ ...(await orig<object>()), recordLedger: ledgerWrites, recordUsage: ledgerWrites }));

const { connectMcp, HEADER_RE, SAMPLE_ARGS } = await import("./helpers");
const { MCP_TOOL_NAMES } = await import("@/lib/mcp-tools");
const { SERVER_VERSION } = await import("@/lib/version");

type Mcp = Awaited<ReturnType<typeof connectMcp>>;
let mcp: Mcp;
beforeAll(async () => {
  mcp = await connectMcp();
});
afterAll(async () => {
  await mcp.close();
});

describe("registry tool MCP", () => {
  it("tool yang terdaftar sama persis dengan katalog", async () => {
    const { tools } = await mcp.client.listTools();
    expect(tools.map((t) => t.name).sort()).toEqual([...MCP_TOOL_NAMES].sort());
  });

  it("versi server dilaporkan ke klien", () => {
    expect(mcp.client.getServerVersion()?.version).toBe(SERVER_VERSION);
  });

  it("tool brief menyatakan dengan jelas tidak memotong kredit", async () => {
    const { tools } = await mcp.client.listTools();
    for (const name of ["jorgtech_kerjakan", "jorgtech_ask_agent", "jorgtech_run_tool", "jorgtech_campaign", "jorgtech_storyboard"]) {
      expect(tools.find((t) => t.name === name)?.description).toMatch(/kamu \(klien AI\) yang mengerjakan.*Tidak memotong kredit Jorgtech/);
    }
  });
});

describe("setiap respons MCP: header benar, 0 kredit, tanpa AI", () => {
  it.each(Object.keys(SAMPLE_ARGS))("%s", async (name) => {
    const res = (await mcp.client.callTool({ name, arguments: SAMPLE_ARGS[name] })) as {
      content: { type: string; text: string }[];
      _meta?: { jorgtech?: Record<string, unknown> };
    };
    const text = res.content[0].text;
    const m = HEADER_RE.exec(text);
    expect(m, text.slice(0, 200)).not.toBeNull();
    expect(m![2].split(", ").sort()).toEqual([...MCP_TOOL_NAMES].sort());
    expect(res._meta?.jorgtech).toMatchObject({ channel: "mcp", biaya_jorgtech: 0, versi_server: SERVER_VERSION });
    if (name === "jorgtech_ask_agent") expect(m![1]).toBe("gading");
  });

  it("prompt agen juga diawali header", async () => {
    const res = await mcp.client.getPrompt({ name: "lingga", arguments: { tugas: "landing page" } });
    const content = res.messages[0].content as { text: string };
    expect(HEADER_RE.exec(content.text)?.[1]).toBe("lingga");
  });

  it("tidak ada pemanggilan API model AI maupun penulisan ledger dari jalur MCP", () => {
    expect(anthropicConstructed).not.toHaveBeenCalled();
    expect(ledgerWrites).not.toHaveBeenCalled();
  });
});

describe("jorgtech_server_info", () => {
  it("memuat versi, daftar tool, dan changelog", async () => {
    const res = (await mcp.client.callTool({ name: "jorgtech_server_info", arguments: {} })) as { content: { text: string }[] };
    const body = JSON.parse(res.content[0].text.replace(HEADER_RE, ""));
    expect(body.versi_server).toBe(SERVER_VERSION);
    expect(body.biaya_jorgtech_jalur_mcp).toBe(0);
    expect(body.tools.map((t: { name: string }) => t.name).sort()).toEqual([...MCP_TOOL_NAMES].sort());
    expect(body.changelog[0].version).toBe(SERVER_VERSION);
  });
});
