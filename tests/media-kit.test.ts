import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

// Penyimpanan Vercel Blob tiruan di memori: data sungguhan tidak tersentuh.
vi.mock("@vercel/blob", async (orig) => (await import("./helpers")).memoryBlob(await orig<Record<string, unknown>>()));
// Generate media harus 0 kredit Jorgtech: ledger tidak boleh ditulis.
const ledgerWrites = vi.fn();
vi.mock("@/lib/usage", async (orig) => ({ ...(await orig<object>()), recordLedger: ledgerWrites, recordUsage: ledgerWrites }));

const { connectMcp, HEADER_RE } = await import("./helpers");
const store = await import("@/lib/project-store");
const { GENERATORS, DEFAULT_GENERATOR, MEDIA_KINDS, mediaKitText } = await import("@/lib/media-generators");
const { buildJobDesk } = await import("@/lib/jobdesk");
const { agents: AGENTS } = await import("@/lib/data");

type Mcp = Awaited<ReturnType<typeof connectMcp>>;
let mcp: Mcp;
const call = async (name: string, args: Record<string, unknown>) => {
  const res = (await mcp.client.callTool({ name, arguments: args })) as { content: { text: string }[]; isError?: boolean };
  const text = res.content[0].text;
  expect(HEADER_RE.test(text), text.slice(0, 120)).toBe(true);
  return { text: text.replace(HEADER_RE, ""), isError: Boolean(res.isError) };
};

beforeAll(async () => {
  process.env.BLOB_READ_WRITE_TOKEN = "vercel_blob_rw_tes_rahasia";
  mcp = await connectMcp();
  await call("jorgtech_project_create", { name: "Iklan Kopi" });
});
afterAll(async () => {
  await mcp.close();
  process.env.BLOB_READ_WRITE_TOKEN = "";
});

describe("registry generator", () => {
  it("id unik, setiap jenis punya bawaan yang valid", () => {
    expect(new Set(GENERATORS.map((g) => g.id)).size).toBe(GENERATORS.length);
    for (const k of MEDIA_KINDS) expect(GENERATORS.find((g) => g.id === DEFAULT_GENERATOR[k])?.jenis).toContain(k);
    expect(DEFAULT_GENERATOR.video).toBe("google-flow");
  });

  it("panduan Google Flow memuat alur tool Flow, batas kredit, dan simpan ke proyek", () => {
    const t = mediaKitText("video");
    for (const s of ["flow_status", "flow_character", "flow_generate", "max_credits", "flow_download", "flow_assemble", "jorgtech_upload_url", "jorgtech_save_result"]) {
      expect(t).toContain(s);
    }
    expect(t).toMatch(/persetujuan pengguna/);
    expect(t).toMatch(/## Alternatif[\s\S]*higgsfield[\s\S]*kling/);
  });

  it("generator yang tidak mendukung jenis itu ditolak dengan daftar pilihan", () => {
    expect(mediaKitText("musik", "kling")).toMatch(/tidak mendukung[\s\S]*epidemic-sound/);
  });
});

describe("jorgtech_media_kit & preferensi proyek", () => {
  it("tanpa proyek: bawaan Google Flow", async () => {
    const { text, isError } = await call("jorgtech_media_kit", { jenis: "video" });
    expect(isError).toBe(false);
    expect(text).toMatch(/google-flow`, bawaan Jorgtech/);
  });

  it("project_update menyimpan generator; media_kit & detail memakainya", async () => {
    const up = await call("jorgtech_project_update", { proyek: "Iklan Kopi", generator: { video: "higgsfield", suara: "edge-tts" } });
    expect(up.isError, up.text).toBe(false);
    expect((await call("jorgtech_media_kit", { jenis: "video", proyek: "Iklan Kopi" })).text).toMatch(/`higgsfield`, preferensi proyek/);
    expect((await call("jorgtech_media_kit", { jenis: "suara", proyek: "Iklan Kopi" })).text).toMatch(/id-ID-ArdiNeural/);
    // pilihan di permintaan menang atas preferensi proyek
    expect((await call("jorgtech_media_kit", { jenis: "video", proyek: "Iklan Kopi", generator: "google-flow" })).text).toMatch(/dipilih di permintaan ini/);
    const brief = await call("jorgtech_ask_agent", { agent: "gading", message: "video iklan kopi 15 detik", proyek: "Iklan Kopi" });
    expect(brief.text).toMatch(/Generator media: Video → Higgsfield/);
  });

  it("generator tidak valid atau salah jenis ditolak; null kembali ke bawaan", async () => {
    expect((await call("jorgtech_project_update", { proyek: "Iklan Kopi", generator: { video: "tidak-ada" } })).isError).toBe(true);
    expect((await call("jorgtech_project_update", { proyek: "Iklan Kopi", generator: { musik: "kling" } })).isError).toBe(true);
    await call("jorgtech_project_update", { proyek: "Iklan Kopi", generator: { video: null } });
    const p = store.findProject(await store.listProjects(), "Iklan Kopi")!;
    expect(p.generator).toEqual({ suara: "edge-tts" });
  });

  it("tidak ada penulisan ledger (0 kredit Jorgtech)", () => {
    expect(ledgerWrites).not.toHaveBeenCalled();
  });
});

describe("job desk agen media", () => {
  it("agen video & desain punya bagian Generate media; agen non-media tidak", () => {
    const gading = AGENTS.find((a) => a.id === "gading")!;
    expect(buildJobDesk(gading.id)).toMatch(/## Generate media[\s\S]*jorgtech_media_kit[\s\S]*Google Flow/);
    const desain = AGENTS.find((a) => a.category === "Desain");
    if (desain) expect(buildJobDesk(desain.id)).toContain("## Generate media");
    const lain = AGENTS.find((a) => a.category !== "Desain" && a.category !== "Video" && !/video|gambar|visual|foto|karakter|seniman|ilustr/i.test(a.role))!;
    expect(buildJobDesk(lain.id)).not.toContain("## Generate media");
  });
});
