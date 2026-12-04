import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { connectMcp } from "./helpers";
import { buildSkillMd, buildTeamSkillMd } from "@/lib/agent-export";
import { agents } from "@/lib/data";
import { buildJobDesk } from "@/lib/jobdesk";
import { MCP_TOOL_NAMES } from "@/lib/mcp-tools";

/** Semua nama tool jorgtech_* yang disebut di sebuah teks. */
const mentioned = (text: string) => new Set(text.match(/jorgtech_[a-z_]+/g) ?? []);

type Mcp = Awaited<ReturnType<typeof connectMcp>>;
let mcp: Mcp;
let registered: string[];
beforeAll(async () => {
  mcp = await connectMcp();
  registered = (await mcp.client.listTools()).tools.map((t) => t.name);
});
afterAll(async () => {
  await mcp.close();
});

function expectSubset(text: string, where: string) {
  const unknown = [...mentioned(text)].filter((n) => !registered.includes(n));
  expect(unknown, `${where} menyebut tool yang tidak terdaftar`).toEqual([]);
}

describe("brief ↔ registry tool selalu sinkron", () => {
  it("instruksi server hanya menyebut tool terdaftar", () => {
    expectSubset(mcp.client.getInstructions() ?? "", "instruksi server");
  });

  it("deskripsi semua tool hanya menyebut tool terdaftar", async () => {
    for (const t of (await mcp.client.listTools()).tools) expectSubset(t.description ?? "", t.name);
  });

  it("job desk, SKILL.md, dan brief MCP ke-177 agen hanya menyebut tool terdaftar, dan memuat daftar tool lengkap", async () => {
    expect(agents.length).toBe(177);
    for (const a of agents) {
      const desk = buildJobDesk(a.id) ?? "";
      expectSubset(desk, `job desk ${a.id}`);
      for (const name of MCP_TOOL_NAMES) expect(desk, `job desk ${a.id} tanpa ${name}`).toContain(name);
      expectSubset(buildSkillMd(a, "https://contoh.test"), `SKILL.md ${a.id}`);
      const res = (await mcp.client.callTool({ name: "jorgtech_ask_agent", arguments: { agent: a.id, message: "tes" } })) as {
        content: { text: string }[];
      };
      expectSubset(res.content[0].text, `brief ${a.id}`);
    }
    expectSubset(buildTeamSkillMd("https://contoh.test", agents.length, ["Iklan"]), "skill tim");
  });
});
