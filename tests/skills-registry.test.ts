import { existsSync } from "node:fs";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { connectMcp, HEADER_RE } from "./helpers";
import { buildSkillMd } from "@/lib/agent-export";
import { agents } from "@/lib/data";
import { buildJobDesk } from "@/lib/jobdesk";
import { REGISTRY, registryEntry } from "@/lib/skill-meta";
import { SKILLS, skillsForAgent } from "@/lib/skills";

const PERMISSIVE = ["MIT", "Apache-2.0", "BSD-2-Clause", "BSD-3-Clause", "ISC", "0BSD", "Unlicense", "CC0-1.0"];

type Mcp = Awaited<ReturnType<typeof connectMcp>>;
let mcp: Mcp;
beforeAll(async () => {
  mcp = await connectMcp();
});
afterAll(async () => {
  await mcp.close();
});

const getSkill = async (nama: string, bagian?: string) => {
  const res = (await mcp.client.callTool({ name: "jorgtech_get_skill", arguments: { nama, ...(bagian ? { bagian } : {}) } })) as {
    content: { text: string }[];
    isError?: boolean;
  };
  expect(HEADER_RE.test(res.content[0].text)).toBe(true);
  return { text: res.content[0].text.replace(HEADER_RE, ""), isError: Boolean(res.isError) };
};

describe("registry skill terkunci", () => {
  it("setiap skill eksternal yang dirujuk agen ada di registry dengan metadata lengkap", () => {
    const external = SKILLS.filter((s) => s.source !== "jorgtech");
    for (const s of external) {
      const e = registryEntry(s.id);
      expect(e, s.id).toBeDefined();
      expect(["ya", "tidak", "cek"]).toContain(e!.boleh_komersial);
      expect(e!.lisensi && e!.tanggal_review && e!.sumber).toBeTruthy();
      if (e!.status !== "sumber-web") expect(e!.commit, s.id).toMatch(/^[0-9a-f]{40}$/);
    }
    // Semua skill yang benar-benar dipakai agen tercakup.
    const used = new Set(agents.flatMap((a) => skillsForAgent(a.id).filter((s) => s.source !== "jorgtech").map((s) => s.id)));
    for (const id of used) expect(registryEntry(id), id).toBeDefined();
  });

  it("hanya lisensi permisif yang disalin, lengkap dengan file LICENSE; sisanya berlabel cek", () => {
    for (const e of REGISTRY) {
      if (e.status === "tersalin") {
        expect(PERMISSIVE, `${e.nama} ${e.lisensi}`).toContain(e.lisensi);
        for (const f of e.file) expect(existsSync(path.join("skills", e.nama, f)), `${e.nama}/${f}`).toBe(true);
        expect((e.file_lisensi ?? []).some((f) => existsSync(path.join("skills", e.nama, f))), `${e.nama} tanpa LICENSE`).toBe(true);
      } else {
        expect(existsSync(path.join("skills", e.nama)), `${e.nama} tidak boleh disalin`).toBe(false);
      }
      // MPL-2.0 boleh untuk pustaka yang hanya dipakai sebagai dependency (tidak disalin); lisensi tidak permisif lain wajib "cek".
      const mplLibrary = e.status === "pustaka" && e.lisensi === "MPL-2.0";
      if (mplLibrary) expect(e.boleh_komersial, e.nama).toBe("ya");
      else if (!PERMISSIVE.includes(e.lisensi)) expect(e.boleh_komersial, e.nama).toBe("cek");
      if (e.status === "terkunci-tautan") expect(e.url_terkunci).toContain(e.commit!);
    }
  });
});

describe("jorgtech_get_skill", () => {
  it("skill tersalin: isi pada commit terkunci + metadata lisensi", async () => {
    const e = registryEntry("copywriting")!;
    const { text, isError } = await getSkill("copywriting");
    expect(isError).toBe(false);
    expect(text).toContain(`commit: ${e.commit}`);
    expect(text).toContain("lisensi: MIT");
    expect(text).toMatch(/## Isi: .*SKILL\.md/);
  });

  it("bagian berupa file referensi (prompt gaya mg-styles-15)", async () => {
    const { text, isError } = await getSkill("gh-mg-styles-15", "prompts/01-flat-vector.md");
    expect(isError).toBe(false);
    expect(text).toContain("## Isi: prompts/01-flat-vector.md");
    expect(text.length).toBeGreaterThan(500);
  });

  it("menerima nama tanpa awalan gh- dan judul", async () => {
    expect((await getSkill("hyperframes")).text).toContain("`gh-hyperframes`");
    expect((await getSkill("Copywriting")).text).toContain("`copywriting`");
  });

  it("skill berlisensi tidak jelas: tidak disalin, diberi URL pada commit terkunci + label cek lisensi", async () => {
    const e = registryEntry("gh-claude-animation-skills")!;
    const { text } = await getSkill("gh-claude-animation-skills");
    expect(text).toContain("Cek lisensi sebelum dipakai komersial");
    expect(text).toContain(`https://raw.githubusercontent.com/artemnovitckii/claude-animation-skills/${e.commit}/skills/`);
    expect(text).not.toMatch(/\/main\//);
  });

  it("pustaka: versi terkunci", async () => {
    const e = registryEntry("gh-gsap")!;
    const { text } = await getSkill("gh-gsap");
    expect(text).toContain(`npm i gsap@${e.paket!.versi}`);
  });

  it("skill buatan Jorgtech tetap bisa diambil", async () => {
    const own = SKILLS.find((s) => s.source === "jorgtech")!;
    expect((await getSkill(own.id)).text).toContain(own.guide);
  });

  it("menolak path traversal dan nama tak dikenal", async () => {
    expect((await getSkill("copywriting", "../../package.json")).isError).toBe(true);
    expect((await getSkill("tidak-ada-skill-ini-xyz")).isError).toBe(true);
  });
});

describe("brief merujuk jorgtech_get_skill, bukan URL GitHub", () => {
  it("tidak ada URL GitHub, git clone, atau 'versi terbaru' yang disuruh ditarik di job desk/SKILL.md mana pun", () => {
    for (const a of agents) {
      for (const text of [buildJobDesk(a.id) ?? "", buildSkillMd(a, "https://contoh.test")]) {
        expect(text, a.id).not.toMatch(/raw\.githubusercontent\.com|github\.com\/|git clone|npx skills add|tarik versi terbaru/i);
      }
    }
  });

  it("job desk Gading memakai jorgtech_get_skill dan memberi label lisensi", () => {
    const desk = buildJobDesk("gading")!;
    expect(desk).toContain('jorgtech_get_skill("gh-claude-animated-shorts")');
    expect(desk).toMatch(/gh-claude-animation-skills[^\n]*Cek lisensi sebelum dipakai komersial/);
    expect(desk).toMatch(/gh-remotion\b[^\n]*Cek lisensi/);
  });
});

describe("pustaka UI/UX untuk agen web", () => {
  it("terkunci di registry, lisensi aman, dan dibagikan ke agen web/UI (tldraw tidak ada)", async () => {
    const { UI_LIBS } = await import("@/lib/ui-library");
    const { skillsForAgent } = await import("@/lib/skills");
    for (const l of UI_LIBS) {
      const e = registryEntry(`gh-${l.id}`);
      expect(e, l.id).toBeDefined();
      expect(e!.status).toBe("pustaka");
      expect(e!.boleh_komersial, l.id).toBe("ya");
      if (l.pkg) expect(e!.paket?.versi, l.id).toMatch(/^\d+\.\d+\.\d+/);
    }
    expect(registryEntry("gh-tldraw")).toBeUndefined();
    const ids = (agent: string) => skillsForAgent(agent).map((s) => s.id);
    expect(ids("pradipta")).toEqual(expect.arrayContaining(["gh-shadcn-ui", "gh-radix-ui", "gh-recharts", "gh-motion"]));
    expect(ids("naswa")).toEqual(expect.arrayContaining(["gh-oklch-picker", "gh-storybook", "gh-axe-core"]));
    expect(ids("lingga")).toEqual(expect.arrayContaining(["gh-tailwindcss", "gh-satori", "gh-lottie-web"]));
    expect(ids("irawan")).toEqual(expect.arrayContaining(["gh-playwright", "gh-axe-core"]));
  });

  it("get_skill pustaka mengembalikan versi npm terkunci", async () => {
    const e = registryEntry("gh-shadcn-ui")!;
    const { text, isError } = await getSkill("gh-shadcn-ui");
    expect(isError).toBe(false);
    expect(text).toContain(`npm shadcn@${e.paket!.versi}`);
  });
});
