import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

// Penyimpanan Vercel Blob tiruan di memori: data sungguhan tidak tersentuh.
vi.mock("@vercel/blob", async (orig) => (await import("./helpers")).memoryBlob(await orig<Record<string, unknown>>()));
// Rencana & papan tugas gratis: ledger tidak boleh ditulis.
const ledgerWrites = vi.fn();
vi.mock("@/lib/usage", async (orig) => ({ ...(await orig<object>()), recordLedger: ledgerWrites, recordUsage: ledgerWrites }));

const { connectMcp, HEADER_RE } = await import("./helpers");
const store = await import("@/lib/project-store");
const { buildTeamPlan, pickDirector, teamPlanText } = await import("@/lib/team-plan");
const { getAgent } = await import("@/lib/data");
const tasksRoute = await import("@/app/api/projects/[id]/tasks/route");
const taskRoute = await import("@/app/api/projects/[id]/tasks/[tid]/route");

type Mcp = Awaited<ReturnType<typeof connectMcp>>;
let mcp: Mcp;
let projectId = "";
const call = async (name: string, args: Record<string, unknown>) => {
  const res = (await mcp.client.callTool({ name, arguments: args })) as { content: { text: string }[]; isError?: boolean; _meta?: { jorgtech?: { biaya_jorgtech?: number } } };
  const text = res.content[0].text;
  expect(HEADER_RE.test(text), text.slice(0, 120)).toBe(true);
  expect(res._meta?.jorgtech?.biaya_jorgtech).toBe(0);
  return { text: text.replace(HEADER_RE, ""), isError: Boolean(res.isError) };
};
const project = async () => store.findProject(await store.listProjects(), projectId)!;

beforeAll(async () => {
  process.env.BLOB_READ_WRITE_TOKEN = "vercel_blob_rw_tes_rahasia";
  mcp = await connectMcp();
  await call("jorgtech_project_create", { name: "Webinar AI" });
  projectId = (await project()).id;
});
afterAll(async () => {
  await mcp.close();
  process.env.BLOB_READ_WRITE_TOKEN = "";
});

describe("rencana direktur (murni)", () => {
  it("tugas video dipimpin Mahesa; langkah berurutan dari tim Video dengan input/output/biaya/brief", () => {
    const plan = buildTeamPlan("video iklan webinar 30 detik 9:16 dengan naskah dan motion graphics");
    expect(plan.director.id).toBe("mahesa");
    expect(plan.steps.length).toBeGreaterThanOrEqual(2);
    expect(plan.steps.length).toBeLessThanOrEqual(6);
    for (const s of plan.steps) {
      expect(s.agent.category).toBe("Video");
      expect(s.agent.id).not.toBe("mahesa");
      expect(s.input && s.output && s.biaya && s.brief).toBeTruthy();
      expect(s.brief).toContain(`agent: "${s.agent.id}"`);
    }
    const ids = plan.steps.map((s) => s.agent.id);
    expect(ids).toContain("gading"); // motion graphics disebut
    expect(ids.indexOf("elang") === -1 || ids.indexOf("elang") < ids.indexOf("gading")).toBe(true); // naskah sebelum produksi
    expect(plan.steps.find((s) => s.agent.id === "gading")!.biaya).toMatch(/Render HTML di laptop: 0/);
  });

  it("direktur dipilih dari tugas; Damar atau non-direktur dialihkan ke direktur kategori", () => {
    expect(pickDirector("video iklan webinar 30 detik").director.id).toBe("prabu"); // Prabu memimpin Pemasaran & Iklan
    expect(pickDirector("strategi marketing peluncuran produk").director.id).toBe("prabu");
    expect(pickDirector("strategi marketing peluncuran produk", "damar").director.id).toBe("prabu");
    expect(pickDirector("apa saja", "mahesa").director.id).toBe("mahesa");
  });

  it("tugas umum/khusus dipimpin tim yang tepat; kategori tanpa direktur dikoordinasikan Damar", () => {
    expect(buildTeamPlan("rekrut 2 admin gudang").director.id).toBe("sukma");
    const desain = buildTeamPlan("desain logo dan identitas brand kafe");
    expect(desain.director.id).toBe("damar");
    expect(desain.steps.map((s) => s.agent.id)).toContain("kusuma");
    const vague = buildTeamPlan("apa saja");
    expect(vague.steps).toHaveLength(0);
    expect(teamPlanText(vague)).toMatch(/terlalu umum/);
  });

  it("tabel rencana adalah satu blok markdown utuh", () => {
    const text = teamPlanText(buildTeamPlan("video iklan webinar 30 detik", { director: "mahesa" }));
    expect(text).toMatch(/\| No \| Agen[^\n]*\n\|---[^\n]*\n\| 1 \|/);
  });

  it("tim favorit proyek diutamakan dalam satu tahap", () => {
    const base = buildTeamPlan("video pendek produk", { director: "mahesa" });
    const prod = base.steps.find((s) => s.stage.id === "produksi")!;
    const alt = ["nara", "haris", "respati", "gading", "bintang"].find((id) => id !== prod.agent.id && getAgent(id))!;
    const withFav = buildTeamPlan("video pendek produk", { director: "mahesa", project: { hired: [alt] } as never });
    expect(withFav.steps.find((s) => s.stage.id === "produksi")!.agent.id).toBe(alt);
  });
});

describe("MCP: rencana tim & papan tugas", () => {
  it("ask_agent ke Direktur mengembalikan rencana; ke spesialis tidak", async () => {
    const dir = await call("jorgtech_ask_agent", { agent: "mahesa", message: "video iklan webinar 30 detik 9:16" });
    expect(dir.text).toMatch(/# Rencana tim: Mahesa[\s\S]*\| No \| Agen \| Input \| Output \| Perkiraan biaya \|[\s\S]*## Brief tiap langkah/);
    const spec = await call("jorgtech_ask_agent", { agent: "gading", message: "video motion 15 detik" });
    expect(spec.text).not.toContain("# Rencana tim");
  });

  it("team_plan + buat_tugas membuat satu tugas per langkah (+ review) di papan proyek", async () => {
    const { text, isError } = await call("jorgtech_team_plan", { tugas: "video iklan webinar 30 detik 9:16", direktur: "Mahesa", proyek: "Webinar AI", buat_tugas: true });
    expect(isError, text).toBe(false);
    const p = await project();
    expect(p.tasks.length).toBeGreaterThanOrEqual(3);
    expect(p.tasks.every((t) => t.status === "antre" && t.source === "mcp" && t.planId && t.agentId)).toBe(true);
    expect(p.tasks.at(-1)!.agentId).toBe("mahesa");
    expect(text).toMatch(/tugas dibuat di papan proyek "Webinar AI"/);
    expect(text).toContain(p.tasks[0].id);
  });

  it("buat_tugas tanpa proyek ditolak", async () => {
    expect((await call("jorgtech_team_plan", { tugas: "video", buat_tugas: true })).isError).toBe(true);
  });

  it("task_move antre → proses → gagal (catatan) → antre; task_list menyaring & meringkas", async () => {
    const t = (await project()).tasks[0];
    expect((await call("jorgtech_task_move", { tugas_id: t.id, status: "proses" })).isError).toBe(false);
    const gagal = await call("jorgtech_task_move", { tugas_id: t.id, status: "gagal", catatan: "render gagal: font tidak ada" });
    expect(gagal.text).toMatch(/→ Gagal/);
    const list = JSON.parse((await call("jorgtech_task_list", { proyek: "Webinar AI", status: "gagal" })).text);
    expect(list.tugas).toHaveLength(1);
    expect(list.tugas[0]).toMatchObject({ id: t.id, catatan: "render gagal: font tidak ada" });
    expect(list.ringkasan.gagal).toBe(1);
    await call("jorgtech_task_move", { tugas_id: t.id, status: "antre" });
    const invalid = (await mcp.client.callTool({ name: "jorgtech_task_move", arguments: { tugas_id: t.id, status: "beres" } })) as { isError?: boolean; content: { text: string }[] };
    expect(invalid.isError).toBe(true);
    expect(invalid.content[0].text).toMatch(/antre.*proses.*selesai.*gagal/);
    expect((await call("jorgtech_task_move", { tugas_id: "task_palsu", status: "proses" })).isError).toBe(true);
  });

  it("save_result dengan tugas_id: tugas otomatis selesai dan tertaut ke hasil", async () => {
    const t = (await project()).tasks[1];
    const res = await call("jorgtech_save_result", { proyek_id: projectId, judul: "Naskah iklan", fileName: "naskah.md", konten: "# Naskah", tugas_id: t.id, agen: "elang" });
    expect(res.isError, res.text).toBe(false);
    expect(res.text).toMatch(/otomatis dipindah ke selesai/);
    const p = await project();
    const done = p.tasks.find((x) => x.id === t.id)!;
    expect(done.status).toBe("selesai");
    expect(p.results!.find((r) => r.id === done.resultId)?.taskId).toBe(t.id);
    // tugas_id dari proyek lain/tidak ada ditolak sebelum menyimpan
    expect((await call("jorgtech_save_result", { proyek_id: projectId, judul: "x", fileName: "x.md", konten: "x", tugas_id: "task_palsu" })).isError).toBe(true);
  });

  it("task_create menambah tugas antre dengan agen dari nama", async () => {
    const { text, isError } = await call("jorgtech_task_create", { proyek: "Webinar AI", judul: "Thumbnail YouTube", agen: "Kencana" });
    expect(isError, text).toBe(false);
    expect((await project()).tasks.at(-1)).toMatchObject({ title: "Thumbnail YouTube", agentId: "kencana", status: "antre" });
    expect((await call("jorgtech_task_create", { proyek: "Webinar AI", judul: "x", agen: "SiapaIni" })).isError).toBe(true);
  });
});

describe("tim favorit", () => {
  it("project_update tim_favorit (nama/id) → detail, list_agents paling atas, agen lain tetap ada", async () => {
    const up = await call("jorgtech_project_update", { proyek: "Webinar AI", tim_favorit: ["Gading", "elang"] });
    expect(up.isError, up.text).toBe(false);
    expect(up.text).toMatch(/Tim favorit: Gading[\s\S]*Elang/);
    const list = JSON.parse((await call("jorgtech_list_agents", { proyek: "Webinar AI" })).text) as { id: string; tim_favorit?: boolean }[];
    expect(list.slice(0, 2).map((a) => a.id).sort()).toEqual(["elang", "gading"]);
    expect(list.slice(0, 2).every((a) => a.tim_favorit)).toBe(true);
    expect(list).toHaveLength(177);
    expect((await call("jorgtech_project_update", { proyek: "Webinar AI", tim_favorit: ["TidakAda"] })).isError).toBe(true);
  });

  it("simpan proyek dari dashboard tidak menimpa tugas yang dibuat lewat MCP", async () => {
    const before = await project();
    const stale = { ...before, tasks: [], hired: ["gading"] };
    const saved = await store.saveProject(stale);
    expect(saved.tasks.length).toBe(before.tasks.length);
    expect(saved.hired).toEqual(["gading"]);
  });
});

describe("API papan tugas (dashboard)", () => {
  const ctx = (params: Record<string, string>) => ({ params: Promise.resolve(params) }) as never;
  it("POST, PATCH (pindah + catatan), DELETE", async () => {
    const created = await tasksRoute.POST(new Request("http://x", { method: "POST", body: JSON.stringify({ title: "Cek subtitle", agentId: "embun" }) }), ctx({ id: projectId }));
    expect(created.status).toBe(200);
    const { task } = (await created.json()) as { task: { id: string; source: string } };
    expect(task.source).toBe("situs");
    const moved = await taskRoute.PATCH(new Request("http://x", { method: "PATCH", body: JSON.stringify({ status: "gagal", note: "teks terpotong" }) }), ctx({ id: projectId, tid: task.id }));
    expect(((await moved.json()) as { task: { status: string; note: string } }).task).toMatchObject({ status: "gagal", note: "teks terpotong" });
    const bad = await taskRoute.PATCH(new Request("http://x", { method: "PATCH", body: JSON.stringify({ status: "beres" }) }), ctx({ id: projectId, tid: task.id }));
    expect(bad.status).toBe(400);
    const del = await taskRoute.DELETE(new Request("http://x", { method: "DELETE" }), ctx({ id: projectId, tid: task.id }));
    expect(((await del.json()) as { project: { tasks: { id: string }[] } }).project.tasks.some((t) => t.id === task.id)).toBe(false);
  });

  it("tidak ada penulisan ledger (0 kredit Jorgtech)", () => {
    expect(ledgerWrites).not.toHaveBeenCalled();
  });
});
