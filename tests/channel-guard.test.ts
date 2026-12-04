import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it, vi } from "vitest";

const constructed = vi.fn();
vi.mock("@anthropic-ai/sdk", () => {
  class FakeAnthropic {
    beta = { messages: { stream: () => ({ fake: true }) } };
    constructor() {
      constructed();
    }
  }
  return { default: FakeAnthropic };
});

const { createClaudeStream } = await import("@/lib/ai-server");
const { ChannelError, runWithChannel } = await import("@/lib/channel");

describe("pengaman keras pemanggilan model AI", () => {
  it("menolak tanpa konteks jalur, sebelum membuat klien API", () => {
    constructed.mockClear();
    expect(() => createClaudeStream("claude-opus-5-5", "sys", [])).toThrow(ChannelError);
    expect(constructed).not.toHaveBeenCalled();
  });

  it("menolak di jalur MCP, sebelum membuat klien API", () => {
    constructed.mockClear();
    expect(() => runWithChannel("mcp", () => createClaudeStream("claude-opus-5-5", "sys", []))).toThrow(/Jalur MCP tidak boleh/);
    expect(constructed).not.toHaveBeenCalled();
  });

  it("mengizinkan di jalur aplikasi", () => {
    constructed.mockClear();
    expect(runWithChannel("app", () => createClaudeStream("claude-opus-5-5", "sys", []))).toEqual({ fake: true });
    expect(constructed).toHaveBeenCalledTimes(1);
  });
});

/** Semua file sumber TypeScript di src/. */
function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return /\.(ts|tsx)$/.test(name) ? [path] : [];
  });
}

describe("pemindaian kode: hanya satu pintu ke API model AI", () => {
  const root = join(process.cwd(), "src");
  const files = sourceFiles(root).map((f) => ({ rel: relative(root, f).replace(/\\/g, "/"), text: readFileSync(f, "utf8") }));

  it("`new Anthropic(` dan `messages.stream(`/`messages.create(` hanya ada di lib/ai-server.ts", () => {
    const offenders = files.filter((f) => /new Anthropic\(|messages\.(stream|create)\(/.test(f.text)).map((f) => f.rel);
    expect(offenders).toEqual(["lib/ai-server.ts"]);
  });

  it("createClaudeStream hanya dipakai oleh route jalur aplikasi /api/generate", () => {
    const users = files.filter((f) => f.rel !== "lib/ai-server.ts" && /createClaudeStream/.test(f.text)).map((f) => f.rel);
    expect(users).toEqual(["app/api/generate/route.ts"]);
  });

  it("kode jalur MCP tidak mengimpor ai-server maupun SDK Anthropic", () => {
    const mcpFiles = files.filter((f) => /^(lib\/mcp-|app\/api\/mcp\/)/.test(f.rel));
    expect(mcpFiles.length).toBeGreaterThan(0);
    for (const f of mcpFiles) expect(f.text, f.rel).not.toMatch(/ai-server|@anthropic-ai\/sdk/);
  });
});
