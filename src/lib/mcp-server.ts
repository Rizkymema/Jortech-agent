/* eslint-disable @typescript-eslint/no-explicit-any -- argumen tool divalidasi zod oleh SDK MCP */
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { findAgent, routeAgent } from "./agent-router";
import { agents, tools, type Agent, type ToolDef } from "./data";
import { buildJobDesk, isDirector } from "./jobdesk";
import { buildTeamPlan, teamPlanText } from "./team-plan";
import { runWithChannel } from "./channel";
import { BRIEF_NOTE, MCP_TOOLS, MCP_TOOL_NAMES } from "./mcp-tools";
import { getSystemPrompt } from "./personas";
import { mediaKitText } from "./media-generators";
import { TASK_STATUSES, TASK_STATUS_LABEL, type Project, type ProjectTask } from "./projects";
import { renderKitText } from "./render-kit";
import { getSkillText } from "./skill-registry";
import { NO_PROJECT_NOTE, projectBlock } from "./project-brief";
import {
  ProjectError,
  addBrandAsset,
  createProject,
  createTasks,
  createUploadUrl,
  describeStorageError,
  findProject,
  listProjects,
  projectsEnabled,
  publicBase,
  publishResult,
  readBrandAsset,
  resultForClient,
  saveResult,
  storageQuotaBytes,
  storageStatus,
  storageUsed,
  unpublishResult,
  updateProject,
  updateTask,
} from "./project-store";
import { site } from "./site";
import { BRIEF_VERSION, CHANGELOG, SERVER_VERSION } from "./version";
import { skillsForAgent } from "./skills";

/**
 * Server MCP Jorgtech. Dibuat per permintaan (stateless) oleh app/api/mcp/route.ts.
 *
 * Lewat MCP, Jorgtech TIDAK menjalankan AI dan TIDAK memakai kredit Jorgtech. Setiap tool mengembalikan
 * "brief kerja": peran agen, skill, dan format hasil. AI pemanggil (Claude, Gemini, ChatGPT, dll.) lalu
 * mengerjakan sendiri dengan model dan kuotanya sendiri, sehingga hasilnya bisa berupa file/proyek nyata.
 * Kredit Jorgtech hanya terpakai saat agen dipakai langsung di situs Jorgtech.
 */

const agentIds = agents.map((a) => a.id) as [string, ...string[]];
const aiTools = tools.filter((t) => t.kind === "ai");
const toolIds = aiTools.map((t) => t.id) as [string, ...string[]];

/** Keluaran handler tool sebelum diberi header. */
type Out = { text: string; isError?: boolean; agentId?: string };

function reply(text: string, isError = false, agentId?: string): Out {
  return { text, ...(isError ? { isError: true } : {}), ...(agentId ? { agentId } : {}) };
}

/** Header mesin-baca di awal setiap respons MCP. */
export function mcpHeader(agentId?: string): { line: string; meta: Record<string, unknown> } {
  const meta = {
    channel: "mcp",
    biaya_jorgtech: 0,
    versi_server: SERVER_VERSION,
    versi_brief: BRIEF_VERSION,
    agen_id: agentId ?? null,
    tool_tersedia: MCP_TOOL_NAMES,
  };
  const line =
    `channel: mcp | biaya_jorgtech: 0 | versi_server: ${SERVER_VERSION} | versi_brief: ${BRIEF_VERSION} | ` +
    `agen_id: ${agentId ?? "-"} | tool_tersedia: [${MCP_TOOL_NAMES.join(", ")}]`;
  return { line, meta };
}

function toResult(out: Out) {
  const h = mcpHeader(out.agentId);
  return {
    content: [{ type: "text" as const, text: `${h.line}\n\n${out.text}` }],
    _meta: { jorgtech: h.meta },
    ...(out.isError ? { isError: true } : {}),
  };
}

const HOW_TO =
  "Kerjakan tugas ini SENDIRI sekarang, memakai peran dan pedoman di bawah. Server Jorgtech tidak menjalankan AI untuk tool ini " +
  "(tidak memakai kredit Jorgtech): hasilnya dibuat olehmu dengan kemampuanmu sendiri. Buat hasil nyata (file, artifact, kode) bila bisa. " +
  "Jangan memanggil tool Jorgtech lagi untuk tugas yang sama; panggil lagi hanya untuk bagian lain yang butuh agen berbeda. " +
  "Setelah selesai, simpan setiap hasil final ke proyek Jorgtech dengan jorgtech_save_result (lihat proyek dengan jorgtech_project_list, " +
  "buat dengan jorgtech_project_create) agar pemilik bisa memantaunya di dashboard.";

/** Brief kerja untuk AI pemanggil: tugas + data proyek + peran lengkap. */
function brief(persona: string, heading: string, task: string, note?: string, dataBlock: string = NO_PROJECT_NOTE): string {
  // Agen memakai job desk lengkap; alat & studio memakai instruksi ringkasnya.
  const system = persona.startsWith("agent:") ? buildJobDesk(persona.slice(6)) : getSystemPrompt(persona, "mcp");
  if (!system) return "";
  return [`# Brief kerja: ${heading}`, note ?? "", HOW_TO, `## Tugas\n${task}`, dataBlock, `## Peran & pedoman\n${system}`].filter(Boolean).join("\n\n");
}

/** Blok data proyek untuk brief (atau catatan bila tidak ada/penyimpanan mati). */
async function dataFor(proyek?: string): Promise<{ block: string; error?: string }> {
  if (!proyek) return { block: NO_PROJECT_NOTE };
  if (!projectsEnabled()) return { block: NO_PROJECT_NOTE, error: "Penyimpanan proyek belum aktif; data proyek tidak bisa dibaca." };
  const p = findProject(await listProjects(), proyek);
  if (!p) return { block: NO_PROJECT_NOTE, error: `Proyek "${proyek}" tidak ditemukan; brief dibuat tanpa data proyek.` };
  return { block: projectBlock(p) };
}

/** Proyek lengkap (untuk tim favorit & generator), atau undefined bila tidak ada/penyimpanan mati. */
async function projectFor(proyek?: string): Promise<Project | undefined> {
  if (!proyek || !projectsEnabled()) return undefined;
  return findProject(await listProjects(), proyek);
}

/** Lampiran rencana tim bila tugas dikirim ke Direktur (bukan Damar). */
async function planAppendix(a: Agent, tugas: string, proyek?: string): Promise<string> {
  if (a.id === "damar" || !isDirector(a)) return "";
  const project = await projectFor(proyek).catch(() => undefined);
  return "\n\n---\n\n" + teamPlanText(buildTeamPlan(tugas, { director: a.id, project }), { project });
}

function taskJson(t: ProjectTask) {
  return {
    id: t.id,
    judul: t.title,
    status: t.status,
    agen: t.agentId,
    urutan: t.order,
    rencana: t.planId,
    catatan: t.note,
    hasil_id: t.resultId,
    jalur: t.source,
    diperbarui: t.updatedAt,
  };
}

const proyekArg = z
  .string()
  .trim()
  .max(120)
  .optional()
  .describe("Opsional: id atau nama proyek Jorgtech. Brand dan fakta proyek otomatis masuk ke brief (tanpa placeholder untuk fakta yang ada).");

function agentHeading(a: Agent) {
  return `${a.name} — ${a.role}`;
}

function describeTool(t: ToolDef) {
  return {
    id: t.id,
    name: t.name,
    description: t.description,
    fields: t.fields.map((f) => ({
      name: f.name,
      label: f.label,
      type: f.type ?? "text",
      ...(f.options ? { options: f.options } : {}),
    })),
  };
}

/** Klien MCP sering menyimpan daftar tool dari saat pertama tersambung; tool baru baru muncul setelah konektor disambung ulang. */
const TOOL_CACHE_NOTE =
  `Bila daftar tool di klienmu kurang dari ${MCP_TOOLS.length} (mis. jorgtech_upload_url atau jorgtech_get_skill tidak ada), klien masih memakai daftar lama: ` +
  "minta pengguna memutus lalu menyambungkan ulang konektor Jorgtech (claude.ai/Claude Desktop: Settings → Connectors; Claude Code: /mcp → reconnect atau claude mcp remove + add).";

const READ_ONLY = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false } as const;

export function createJorgtechMcpServer(): McpServer {
  const server = new McpServer(
    { name: "jorgtech", version: SERVER_VERSION },
    {
      instructions:
        `${site.name}: tim ${agents.length} agen AI untuk bisnis (pemasaran, iklan, konten, video, desain, pengembangan, keuangan, SDM, ` +
        "penjualan, operasional, properti, kesehatan, asuransi, pelatihan, kuliner, konstruksi, ekspor). " +
        `Server Jorgtech MCP versi ${SERVER_VERSION} (brief ${BRIEF_VERSION}). ` +
        "Untuk tugas bisnis atau kreatif apa pun, panggil jorgtech_kerjakan dengan tugas pengguna: bila pengguna menyebut nama agen " +
        "(mis. 'pakai Lingga'), isi `agent`; bila tidak, server memilih agen yang paling cocok. Tool ini mengembalikan BRIEF KERJA " +
        "(peran, skill, format hasil), bukan jawaban jadi: kamu yang mengerjakan tugasnya sendiri dengan peran itu, dan sebisa mungkin " +
        "menghasilkan file/artifact/proyek nyata. Jalur MCP tidak pernah memanggil model AI di server dan tidak memotong kredit Jorgtech; " +
        "setiap respons diawali header channel/biaya/versi. Cek versi dan daftar tool dengan jorgtech_server_info. " +
        "Setiap hasil final disimpan ke folder proyek di dashboard Jorgtech dengan jorgtech_save_result (jorgtech_project_list untuk melihat proyek, " +
        "jorgtech_project_create untuk membuat; file besar lewat jorgtech_upload_url). " +
        `Server ini punya ${MCP_TOOLS.length} tool: ${MCP_TOOL_NAMES.join(", ")}. ${TOOL_CACHE_NOTE}`,
    },
  );

  // Semua tool didaftarkan lewat pembungkus ini: nama wajib ada di katalog (lib/mcp-tools), handler berjalan di jalur
  // "mcp" (pengaman AI aktif), dan setiap respons diberi header mesin-baca.
  const registered: string[] = [];
  const tool = <C extends { description: string }>(
    name: string,
    config: C,
    handler: (args: never, extra: { signal: AbortSignal }) => Out | Promise<Out>,
  ) => {
    const info = MCP_TOOLS.find((t) => t.name === name);
    if (!info) throw new Error(`Tool ${name} tidak ada di katalog MCP_TOOLS.`);
    registered.push(name);
    const description = info.brief ? `${config.description} ${BRIEF_NOTE}` : config.description;
    const wrapped = (args: never, extra: { signal: AbortSignal }) => runWithChannel("mcp", async () => toResult(await handler(args, extra)));
    (server.registerTool as unknown as (n: string, c: unknown, h: unknown) => void)(name, { ...config, description }, wrapped);
  };

  // Setiap agen juga tersedia sebagai prompt MCP: di Claude Code muncul sebagai /mcp__jorgtech__<id>.
  for (const a of agents) {
    server.registerPrompt(
      a.id,
      {
        title: agentHeading(a),
        description: a.description,
        argsSchema: { tugas: z.string().describe(`Tugas untuk ${a.name}, mis. "${a.starters[0]}"`) },
      },
      ({ tugas }) => ({
        messages: [
          {
            role: "user" as const,
            content: { type: "text" as const, text: `${mcpHeader(a.id).line}\n\n${brief(`agent:${a.id}`, agentHeading(a), tugas)}` },
          },
        ],
      }),
    );
  }

  tool(
    "jorgtech_list_agents",
    {
      title: "Daftar agen AI",
      description:
        `Daftar ${agents.length} anggota Tim AI beserta peran, kategori, keahlian, dan skill. Pakai id-nya di jorgtech_ask_agent. ` +
        "Isi `query` atau `category` untuk menyaring (mis. query 'iklan meta' atau category 'Keuangan').",
      inputSchema: {
        query: z.string().trim().max(100).optional().describe("Kata kunci: nama, peran, atau keahlian."),
        category: z.string().trim().max(60).optional().describe("Kategori, mis. Iklan, Video, Keuangan, SDM, Kesehatan."),
        proyek: z.string().trim().max(120).optional().describe("Opsional: id/nama proyek; tim favorit proyek tampil paling atas (agen lain tetap ada)."),
      },
      annotations: READ_ONLY,
    },
    async ({ query, category, proyek }: any) => {
      const q = query?.toLowerCase();
      const cat = category?.toLowerCase();
      const fav = new Set((await projectFor(proyek).catch(() => undefined))?.hired ?? []);
      const list = agents.filter(
        (a) =>
          (!cat || a.category.toLowerCase() === cat) &&
          (!q || `${a.name} ${a.role} ${a.description} ${a.skills.join(" ")}`.toLowerCase().includes(q)),
      );
      if (!list.length) return reply("Tidak ada agen yang cocok. Coba kata kunci lain atau kosongkan filter.");
      if (fav.size) list.sort((x, y) => Number(fav.has(y.id)) - Number(fav.has(x.id)));
      return reply(
        JSON.stringify(
          list.map((a) => ({
            id: a.id,
            ...(fav.has(a.id) ? { tim_favorit: true } : {}),
            name: a.name,
            role: a.role,
            category: a.category,
            description: a.description,
            expertise: a.skills,
            skills: skillsForAgent(a.id).map((s) => s.name),
          })),
          null,
          2,
        ),
      );
    },
  );

  tool(
    "jorgtech_kerjakan",
    {
      title: "Kerjakan tugas dengan tim AI",
      description:
        "Pilih agen Jorgtech yang tepat untuk tugas bisnis/kreatif dan kembalikan brief kerjanya (peran, skill, format hasil). " +
        "Bila pengguna menyebut agen (nama atau id, mis. 'Lingga'), isi `agent`; bila tidak, agen dipilih dari kata kunci tugas " +
        "(mis. landing page → Pembuat Landing Page, iklan Meta → Media Buyer Meta Ads). Setelah itu KAMU yang mengerjakan tugasnya " +
        "dengan brief tersebut dan membuat hasil nyata (file, artifact, kode). Tidak memakai kredit Jorgtech.",
      inputSchema: {
        proyek: proyekArg,
        tugas: z.string().trim().min(1).max(12_000).describe("Tugas lengkap dari pengguna beserta konteks pentingnya."),
        agent: z.string().trim().max(60).optional().describe("Nama atau id agen bila pengguna menyebutnya. Kosongkan untuk dipilih otomatis."),
      },
      annotations: READ_ONLY,
    },
    async ({ tugas, agent: requested, proyek }: any) => {
      const data = await dataFor(proyek);
      let chosen = requested ? findAgent(requested) : undefined;
      if (requested && !chosen) {
        return reply(`Agen "${requested}" tidak ditemukan. Pakai jorgtech_list_agents untuk mencari nama yang benar, atau kosongkan agent.`, true);
      }
      let note: string;
      if (chosen) {
        note = `Agen: **${chosen.name}** (${chosen.role}), sesuai permintaan pengguna.`;
      } else {
        const route = routeAgent(tugas);
        chosen = route.agent;
        const alt = route.alternatives.length ? ` Alternatif: ${route.alternatives.map((a) => `${a.name} (${a.role})`).join(", ")}.` : "";
        note = route.explicit
          ? `Agen: **${chosen.name}** (${chosen.role}), disebut di tugas.`
          : `Agen: **${chosen.name}** (${chosen.role}), dipilih otomatis karena: ${route.reasons.join(", ")}.${alt}`;
      }
      return reply(
        brief(`agent:${chosen.id}`, agentHeading(chosen), tugas, [`${note} Sebutkan ke pengguna bahwa tugas ini dikerjakan sebagai ${chosen.name}.`, data.error].filter(Boolean).join(" "), data.block) +
          (await planAppendix(chosen, tugas, proyek)),
        false,
        chosen.id,
      );
    },
  );

  tool(
    "jorgtech_ask_agent",
    {
      title: "Brief agen tertentu",
      description:
        "Mengembalikan brief kerja satu anggota Tim AI (mis. rani untuk riset pasar, kiki untuk konten, iko untuk iklan) untuk tugas yang " +
        "diberikan. Kamu yang mengerjakan tugasnya dengan peran itu. Bila agennya Direktur (mis. mahesa untuk Video, prabu untuk Pemasaran), " +
        "respons juga memuat RENCANA tim (langkah, agen, input, output, perkiraan biaya, brief tiap langkah). Tidak memakai kredit Jorgtech.",
      inputSchema: {
        proyek: proyekArg,
        agent: z.enum(agentIds).describe("Id agen dari jorgtech_list_agents, mis. rani, kiki, iko."),
        message: z.string().trim().min(1).max(12_000).describe("Tugas atau pertanyaan untuk agen."),
      },
      annotations: READ_ONLY,
    },
    async ({ agent, message, proyek }: any) => {
      const a = agents.find((x) => x.id === agent)!;
      const data = await dataFor(proyek);
      return reply(brief(`agent:${a.id}`, agentHeading(a), message, data.error, data.block) + (await planAppendix(a, message, proyek)), false, a.id);
    },
  );

  tool(
    "jorgtech_list_tools",
    {
      title: "Daftar alat cepat",
      description: "Daftar alat cepat (caption, deskripsi produk, hook iklan, dst.) beserta kolom isian yang dibutuhkan.",
      annotations: READ_ONLY,
    },
    async () => reply(JSON.stringify(aiTools.map(describeTool), null, 2)),
  );

  tool(
    "jorgtech_run_tool",
    {
      title: "Alat cepat",
      description:
        "Mengembalikan instruksi satu alat cepat beserta isian pengguna; kamu yang membuat hasilnya. Isi `inputs` dengan nama kolom " +
        'dari jorgtech_list_tools, mis. {"produk": "Sambal roa botol 200gr", "gaya": "Santai"}. Tidak memakai kredit Jorgtech.',
      inputSchema: {
        proyek: proyekArg,
        tool: z.enum(toolIds).describe("Id alat dari jorgtech_list_tools."),
        inputs: z.record(z.string(), z.string()).describe("Nilai tiap kolom, kuncinya nama kolom."),
      },
      annotations: READ_ONLY,
    },
    async ({ tool, inputs, proyek }: any) => {
      const def = aiTools.find((t) => t.id === tool);
      if (!def) return reply("Alat tidak dikenal.", true);

      const values: Record<string, string> = {};
      const missing: string[] = [];
      for (const f of def.fields) {
        const raw = (inputs[f.name] ?? "").trim();
        if (f.type === "select") values[f.name] = f.options?.includes(raw) ? raw : (f.options?.[0] ?? "");
        else if (raw) values[f.name] = raw;
        else missing.push(`${f.name} (${f.label})`);
      }
      if (missing.length) return reply(`Kolom wajib belum diisi: ${missing.join(", ")}.`, true);

      const content = def.fields.map((f) => `${f.label}: ${values[f.name]}`).join("\n");
      const data = await dataFor(proyek);
      return reply(brief(`tool:${tool}`, def.name, content, data.error, data.block));
    },
  );

  tool(
    "jorgtech_campaign",
    {
      title: "Rencana kampanye pemasaran",
      description:
        "Brief Studio Kampanye: kamu menyusun rencana kampanye dari brief (ide besar, audiens, hook, copy iklan, kalender konten) dan " +
        "menyimpannya sebagai dokumen. Tidak memakai kredit Jorgtech.",
      inputSchema: {
        proyek: proyekArg,
        product: z.string().trim().min(1).max(2000).describe("Produk atau bisnis yang dipromosikan."),
        audience: z.string().trim().max(1000).optional().describe("Target audiens. Kosongkan agar dipilihkan yang paling cocok."),
        goal: z.string().trim().max(100).default("Penjualan").describe("Tujuan: Penjualan, Awareness, Leads, atau Launching produk."),
        budget: z.string().trim().max(50).default("3.000.000").describe("Budget dalam rupiah, mis. 3.000.000."),
        channels: z.array(z.string().trim().max(50)).max(8).default(["Instagram", "TikTok"]).describe("Kanal, mis. Instagram, TikTok, WhatsApp."),
      },
      annotations: READ_ONLY,
    },
    async ({ product, audience, goal, budget, channels, proyek }: any) => {
      const data = await dataFor(proyek);
      return reply(
        brief(
          "studio:marketing",
          "Studio Kampanye",
          [
            `Produk/bisnis: ${product}`,
            `Target audiens: ${audience || "(tentukan yang paling cocok)"}`,
            `Tujuan kampanye: ${goal}`,
            `Budget: Rp ${budget}`,
            `Kanal: ${channels.join(", ") || "(sarankan)"}`,
          ].join("\n"),
          data.error,
          data.block,
        ),
      );
    },
  );

  tool(
    "jorgtech_storyboard",
    {
      title: "Storyboard video",
      description:
        "Brief Studio Sinema: kamu menyusun storyboard 6 shot (visual, kamera, durasi, suara) dari satu logline, lalu membuat gambar/video " +
        "bila punya tool-nya. Tidak memakai kredit Jorgtech.",
      inputSchema: {
        proyek: proyekArg,
        logline: z.string().trim().min(1).max(2000).describe("Ide cerita dalam satu atau dua kalimat."),
        genre: z.string().trim().max(60).default("Iklan produk").describe("Iklan produk, Drama, Aksi, Dokumenter, Horor, atau Komedi."),
        mood: z.string().trim().max(60).default("Hangat").describe("Hangat, Misterius, Energik, Melankolis, atau Epik."),
        format: z.string().trim().max(60).default("Sinema 2.39:1").describe("Sinema 2.39:1, Landscape 16:9, atau Vertikal 9:16."),
      },
      annotations: READ_ONLY,
    },
    async ({ logline, genre, mood, format, proyek }: any) => {
      const data = await dataFor(proyek);
      return reply(brief("studio:cinema", "Studio Sinema", `Logline: ${logline}\nGenre: ${genre}\nMood: ${mood}\nFormat: ${format}`, data.error, data.block));
    },
  );

  /* ---------------- Proyek: hasil kerja tersimpan di dashboard Jorgtech ---------------- */

  const STORAGE_OFF =
    "Folder proyek Jorgtech belum aktif (penyimpanan server belum dihubungkan). Beri tahu pengguna untuk menghubungkan Vercel Blob di project Vercel, " +
    "lalu deploy ulang. Sementara itu, simpan hasil sebagai file di perangkat/percakapan pengguna.";

  const projectError = (error: unknown) => {
    if (error instanceof ProjectError) return reply(error.message, true);
    console.error("[mcp:project]", error);
    return reply(
      `${describeStorageError(error)} Sampaikan penyebab ini ke pemilik server; sementara itu simpan hasil sebagai file di perangkat/percakapan pengguna.`,
      true,
    );
  };

  tool(
    "jorgtech_project_list",
    {
      title: "Daftar proyek Jorgtech",
      description:
        "Daftar proyek di dashboard Jorgtech beserta jumlah dan hasil terbarunya. Isi `project` (id atau nama) untuk melihat semua hasil satu proyek. " +
        "Pakai sebelum menyimpan hasil supaya masuk ke proyek yang benar.",
      inputSchema: { project: z.string().trim().max(120).optional().describe("Id atau nama proyek untuk melihat semua hasilnya.") },
      annotations: READ_ONLY,
    },
    async ({ project }: any) => {
      if (!projectsEnabled()) return reply(STORAGE_OFF, true);
      try {
        const list = await listProjects();
        if (project) {
          const p = findProject(list, project);
          if (!p) return reply(`Proyek "${project}" tidak ditemukan.`, true);
          return reply(
            JSON.stringify(
              {
                id: p.id,
                name: p.name,
                description: p.description,
                status: p.status,
                results: (p.results ?? []).map((r) => ({ id: r.id, title: r.title, fileName: r.fileName, kind: r.kind, agent: r.agentId, source: r.source, summary: r.summary, createdAt: r.createdAt })),
              },
              null,
              2,
            ),
          );
        }
        if (!list.length) return reply("Belum ada proyek. Buat dengan jorgtech_project_create.");
        return reply(
          JSON.stringify(
            list.map((p) => ({
              id: p.id,
              name: p.name,
              status: p.status,
              category: p.category,
              results: (p.results ?? []).length,
              latest: (p.results ?? []).slice(0, 3).map((r) => `${r.title} (${r.fileName})`),
            })),
            null,
            2,
          ),
        );
      } catch (error) {
        return projectError(error);
      }
    },
  );

  tool(
    "jorgtech_project_create",
    {
      title: "Buat proyek Jorgtech",
      description: "Membuat proyek baru di dashboard Jorgtech (folder untuk hasil kerja). Cek dulu dengan jorgtech_project_list agar tidak dobel.",
      inputSchema: {
        name: z.string().trim().min(1).max(120).describe("Nama proyek, mis. 'Peluncuran Kopi Senja'."),
        description: z.string().trim().max(1000).optional().describe("Tujuan proyek dalam 1-2 kalimat."),
        category: z.string().trim().max(60).optional().describe("Pemasaran, Produk digital, Toko online, Konten, Operasional, atau Lainnya."),
      },
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
    },
    async ({ name, description, category }: any) => {
      if (!projectsEnabled()) return reply(STORAGE_OFF, true);
      try {
        const existing = findProject(await listProjects(), name);
        if (existing && existing.name.toLowerCase() === name.toLowerCase()) {
          return reply(`Proyek "${existing.name}" sudah ada (id ${existing.id}). Pakai proyek itu.`);
        }
        const p = await createProject({ name, description, category });
        return reply(`Proyek dibuat: "${p.name}" (id ${p.id}). Simpan hasil ke proyek ini dengan jorgtech_save_result.`);
      } catch (error) {
        return projectError(error);
      }
    },
  );

  tool(
    "jorgtech_project_detail",
    {
      title: "Detail proyek & brand",
      description:
        "Data lengkap satu proyek: deskripsi, warna brand per peran (latar, utama, aksen, cta, teks), nada bahasa, aset (font/logo), dan fakta " +
        "key-value (mis. tanggal_webinar, harga, link_daftar). Pakai sebelum membuat konten agar tidak ada placeholder. Gratis.",
      inputSchema: { proyek: z.string().trim().min(1).max(120).describe("Id atau nama proyek.") },
      annotations: READ_ONLY,
    },
    async ({ proyek }: any) => {
      if (!projectsEnabled()) return reply(STORAGE_OFF, true);
      try {
        const p = findProject(await listProjects(), proyek);
        if (!p) return reply(`Proyek "${proyek}" tidak ditemukan.`, true);
        return reply(projectBlock(p));
      } catch (error) {
        return projectError(error);
      }
    },
  );

  tool(
    "jorgtech_project_update",
    {
      title: "Ubah data proyek & brand",
      description:
        "Mengubah data proyek: nama, deskripsi, nada bahasa, tim favorit, generator media, warna brand per peran (hex #RRGGBB; null menghapus), fakta key-value " +
        "(kunci huruf kecil_garis_bawah; null menghapus), dan mengunggah aset brand (font .woff2/.woff/.ttf/.otf, logo/gambar PNG/JPG/WebP/SVG, " +
        "maks 2 MB, base64). Konfirmasi ke pengguna sebelum mengubah data penting. Gratis.",
      inputSchema: {
        proyek: z.string().trim().min(1).max(120).describe("Id atau nama proyek."),
        nama: z.string().trim().max(120).optional(),
        deskripsi: z.string().trim().max(1000).optional(),
        nada: z.string().trim().max(500).optional().describe("Nada bahasa brand, mis. 'santai, hangat, pakai kamu'."),
        warna: z
          .object({ latar: z.string().nullable().optional(), utama: z.string().nullable().optional(), aksen: z.string().nullable().optional(), cta: z.string().nullable().optional(), teks: z.string().nullable().optional() })
          .optional()
          .describe("Warna per peran, hex #RRGGBB."),
        fakta: z.record(z.string(), z.string().nullable()).optional().describe('Fakta key-value, mis. {"tanggal_webinar": "12 Januari 2027", "harga": "Rp99.000"}.'),
        generator: z
          .object({ video: z.string().nullable().optional(), gambar: z.string().nullable().optional(), suara: z.string().nullable().optional(), musik: z.string().nullable().optional() })
          .optional()
          .describe("Generator media pilihan proyek per jenis (id dari jorgtech_media_kit), mis. {\"video\": \"google-flow\"}; null = bawaan."),
        tim_favorit: z
          .array(z.string().trim().min(1).max(60))
          .max(30)
          .optional()
          .describe("Tim favorit proyek (nama atau id agen), menggantikan daftar lama; [] mengosongkan. Hanya prioritas: semua agen tetap bisa dipanggil."),
        aset: z
          .array(
            z.object({
              nama: z.string().trim().max(80),
              tipe: z.enum(["font", "logo", "gambar"]),
              fileName: z.string().trim().min(1).max(120),
              contentBase64: z.string().max(2_900_000),
              mimeType: z.string().trim().max(80).optional(),
            }),
          )
          .max(5)
          .optional()
          .describe("Aset brand yang diunggah (base64)."),
      },
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
    },
    async ({ proyek, nama, deskripsi, nada, warna, fakta, generator, tim_favorit, aset }: any) => {
      if (!projectsEnabled()) return reply(STORAGE_OFF, true);
      let timFavorit: string[] | undefined;
      if (tim_favorit) {
        const missing = (tim_favorit as string[]).filter((r) => !findAgent(r));
        if (missing.length) return reply(`Agen tidak ditemukan: ${missing.join(", ")}. Cek dengan jorgtech_list_agents.`, true);
        timFavorit = (tim_favorit as string[]).map((r) => findAgent(r)!.id);
      }
      try {
        let p = await updateProject(proyek, { nama, deskripsi, nada, warna, fakta, generator, timFavorit });
        for (const a of aset ?? []) p = (await addBrandAsset(p.id, a)).project;
        return reply(`Data proyek diperbarui.\n\n${projectBlock(p)}`);
      } catch (error) {
        return projectError(error);
      }
    },
  );

  tool(
    "jorgtech_project_asset",
    {
      title: "Ambil aset brand (data: URI)",
      description:
        "Mengembalikan font/logo/gambar proyek sebagai data: URI (dan @font-face untuk font), siap disematkan di HTML atau video " +
        "agar memenuhi kontrak render (tanpa request jaringan). Gratis.",
      inputSchema: {
        proyek: z.string().trim().min(1).max(120).describe("Id atau nama proyek."),
        aset: z.string().trim().min(1).max(120).describe("Id, nama, atau nama file aset (lihat jorgtech_project_detail)."),
      },
      annotations: READ_ONLY,
    },
    async ({ proyek, aset }: any) => {
      if (!projectsEnabled()) return reply(STORAGE_OFF, true);
      try {
        const found = await readBrandAsset(proyek, aset);
        if (!found) return reply(`Aset "${aset}" tidak ditemukan di proyek "${proyek}".`, true);
        const { asset, data } = found;
        const uri = `data:${asset.mime};base64,${data.toString("base64")}`;
        const usage =
          asset.tipe === "font"
            ? `@font-face { font-family: "${asset.nama}"; src: url("${uri}") format("${asset.mime.split("/")[1] === "ttf" ? "truetype" : asset.mime.split("/")[1] === "otf" ? "opentype" : asset.mime.split("/")[1]}"); }`
            : `<img src="${uri}" alt="${asset.nama}">`;
        return reply(`Aset ${asset.tipe} "${asset.nama}" (${asset.fileName}, ${asset.size} byte).\n\n## Pemakaian\n\n${usage}`);
      } catch (error) {
        return projectError(error);
      }
    },
  );

  tool(
    "jorgtech_save_result",
    {
      title: "Simpan hasil ke proyek",
      description:
        "Menyimpan satu hasil final (halaman HTML, dokumen, tabel, kode, gambar, video) ke folder proyek di dashboard Jorgtech supaya pemilik bisa " +
        "memantau, mempratinjau, dan mengunduhnya. Teks kirim lewat `konten`; file biner kecil lewat `contentBase64` (maks ±3 MB); " +
        "file besar (mis. MP4 hasil render) unggah dulu ke URL dari jorgtech_upload_url lalu kirim `url` = upload_id-nya. Sertakan `catatan_qa`. Gratis.",
      inputSchema: {
        proyek_id: z.string().trim().min(1).max(120).optional().describe("Id atau nama proyek (dari jorgtech_project_list)."),
        project: z.string().trim().min(1).max(120).optional().describe("Nama lama untuk proyek_id."),
        judul: z.string().trim().min(1).max(160).optional().describe("Judul hasil, mis. 'Iklan webinar 30 dtk 9:16 v1'."),
        title: z.string().trim().min(1).max(160).optional().describe("Nama lama untuk judul."),
        fileName: z.string().trim().min(1).max(120).optional().describe("Nama file dengan ekstensi (tidak perlu bila memakai url/upload_id)."),
        tipe: z.string().trim().max(120).optional().describe("Tipe MIME, mis. text/html, image/png, video/mp4."),
        konten: z.string().max(4_000_000).optional().describe("Isi file teks."),
        content: z.string().max(4_000_000).optional().describe("Nama lama untuk konten."),
        contentBase64: z.string().max(5_600_000).optional().describe("Isi file biner kecil dalam base64."),
        url: z.string().trim().max(4000).optional().describe("upload_id dari jorgtech_upload_url (file sudah diunggah)."),
        agen: z.string().trim().max(60).optional().describe("Nama atau id agen Jorgtech yang dipakai, mis. Gading."),
        agent: z.string().trim().max(60).optional().describe("Nama lama untuk agen."),
        catatan_qa: z.string().trim().max(2000).optional().describe("Hasil cek kualitas: kriteria lolos, hash_identik, contact sheet, kekurangan."),
        tugas_id: z.string().trim().max(60).optional().describe("Id tugas di papan proyek yang diselesaikan hasil ini (dari jorgtech_task_list); tugas otomatis pindah ke selesai."),
        summary: z.string().trim().max(600).optional().describe("Ringkasan 1-2 kalimat tentang hasil ini."),
        mimeType: z.string().trim().max(120).optional().describe("Nama lama untuk tipe."),
      },
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
    },
    async (a: any) => {
      if (!projectsEnabled()) return reply(STORAGE_OFF, true);
      const project = a.proyek_id ?? a.project;
      const title = a.judul ?? a.title;
      const content = a.konten ?? a.content;
      if (!project || !title) return reply("Wajib: `proyek_id` dan `judul`.", true);
      if (!content && !a.contentBase64 && !a.url) return reply("Isi kosong: kirim `konten` (teks), `contentBase64` (biner kecil), atau `url` (upload_id untuk file besar).", true);
      if (!a.url && !a.fileName) return reply("Wajib: `fileName` (dengan ekstensi) bila tidak memakai upload_id.", true);
      try {
        const agentRef = a.agen ?? a.agent;
        const agentId = agentRef ? findAgent(agentRef)?.id : undefined;
        const { project: p, result, task } = await saveResult({
          project,
          title,
          fileName: a.fileName ?? "",
          content,
          contentBase64: a.contentBase64,
          mimeType: a.tipe ?? a.mimeType,
          uploadId: a.url,
          agentId,
          summary: a.summary,
          qaNotes: a.catatan_qa,
          taskId: a.tugas_id,
          source: "mcp",
        });
        return reply(
          `Tersimpan di proyek "${p.name}": ${result.title} (${result.fileName}, id \`${result.id}\`). Pemilik bisa melihatnya di dashboard Jorgtech → Proyek → ${p.name} → Hasil.` +
            (task ? ` Tugas "${task.title}" (\`${task.id}\`) otomatis dipindah ke selesai.` : "") +
            (result.kind === "html" ? " Untuk URL publik: jorgtech_page_publish (minta konfirmasi pengguna dulu)." : ""),
        );
      } catch (error) {
        return projectError(error);
      }
    },
  );

  tool(
    "jorgtech_upload_url",
    {
      title: "URL upload file besar",
      description:
        "Membuat URL PUT bertanda tangan (berlaku 1 jam) untuk mengunggah file besar langsung ke penyimpanan proyek: MP4/WebM, PNG/JPG/WebP/GIF, " +
        "PDF, HTML, MP3/WAV, maks 200 MB, dalam kuota penyimpanan. Setelah upload berhasil, panggil jorgtech_save_result dengan `url` = upload_id. Gratis.",
      inputSchema: {
        proyek_id: z.string().trim().min(1).max(120).describe("Id atau nama proyek."),
        nama: z.string().trim().min(1).max(120).describe("Nama file dengan ekstensi, mis. iklan-webinar-9x16.mp4."),
        tipe: z.string().trim().max(120).optional().describe("Tipe MIME, mis. video/mp4 (ditebak dari ekstensi bila kosong)."),
        ukuran: z.number().int().positive().optional().describe("Ukuran file dalam byte (untuk cek kuota lebih awal)."),
      },
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: true },
    },
    async ({ proyek_id, nama, tipe, ukuran }: any) => {
      if (!projectsEnabled()) return reply(STORAGE_OFF, true);
      try {
        const up = await createUploadUrl(proyek_id, { fileName: nama, mimeType: tipe, size: ukuran });
        return reply(
          [
            `URL upload untuk "${up.fileName}" di proyek "${up.project.name}" (berlaku sampai ${new Date(up.validUntil).toISOString()}).`,
            "",
            `upload_id: ${up.uploadId}`,
            "",
            "Unggah dengan:",
            "```bash",
            `curl -X PUT "${up.url}" -H "x-content-type: ${up.mime}" -H "x-api-version: 13" --data-binary @${up.fileName}`,
            "```",
            `Lalu: jorgtech_save_result({ proyek_id: "${up.project.id}", judul: "...", url: "<upload_id di atas>", catatan_qa: "..." }).`,
          ].join("\n"),
        );
      } catch (error) {
        return projectError(error);
      }
    },
  );

  tool(
    "jorgtech_result_list",
    {
      title: "Daftar hasil proyek",
      description: "Daftar hasil di satu proyek (opsional filter tipe: html, dokumen, data, gambar, video, audio, kode, slide), dengan agen, jalur, catatan QA, dan URL publik. Gratis.",
      inputSchema: {
        proyek_id: z.string().trim().min(1).max(120).describe("Id atau nama proyek."),
        tipe: z.enum(["html", "dokumen", "data", "gambar", "video", "audio", "kode", "slide", "lainnya"]).optional(),
      },
      annotations: READ_ONLY,
    },
    async ({ proyek_id, tipe }: any) => {
      if (!projectsEnabled()) return reply(STORAGE_OFF, true);
      try {
        const list = await listProjects();
        const p = findProject(list, proyek_id);
        if (!p) return reply(`Proyek "${proyek_id}" tidak ditemukan.`, true);
        const base = publicBase();
        const items = (p.results ?? [])
          .filter((r) => !tipe || r.kind === tipe)
          .map((r) => ({
            id: r.id,
            judul: r.title,
            file: r.fileName,
            tipe: r.kind,
            ukuran_byte: r.size,
            agen: r.agentId ?? null,
            jalur: r.source === "mcp" ? "mcp" : "app",
            catatan_qa: r.qaNotes ?? null,
            url_publik: r.published ? `${base}/p/${r.published.slug}` : null,
            dibuat: r.createdAt,
          }));
        const used = storageUsed(list);
        return reply(
          JSON.stringify({ proyek: { id: p.id, nama: p.name }, kuota: { terpakai_byte: used, batas_byte: storageQuotaBytes() }, hasil: items }, null, 2),
        );
      } catch (error) {
        return projectError(error);
      }
    },
  );

  tool(
    "jorgtech_result_get",
    {
      title: "Ambil satu hasil",
      description: "Mengambil satu hasil berdasarkan id: teks kecil (HTML/MD/CSV/JSON ≤200 KB) dikembalikan langsung; file besar/biner lewat URL unduh bertanda tangan (1 jam). Gratis.",
      inputSchema: { id: z.string().trim().min(1).max(80).describe("Id hasil (dari jorgtech_result_list atau jorgtech_save_result).") },
      annotations: READ_ONLY,
    },
    async ({ id }: any) => {
      if (!projectsEnabled()) return reply(STORAGE_OFF, true);
      try {
        const r = await resultForClient(id);
        if (!r) return reply(`Hasil "${id}" tidak ditemukan.`, true);
        const meta = `# ${r.result.title}\nproyek: ${r.project.name} · file: ${r.result.fileName} · tipe: ${r.result.mime} · ${r.result.size} byte · jalur: ${r.result.source === "mcp" ? "mcp" : "app"}${r.result.qaNotes ? `\nCatatan QA: ${r.result.qaNotes}` : ""}`;
        return reply(r.text !== undefined ? `${meta}\n\n${r.text}` : `${meta}\n\nUnduh (berlaku 1 jam): ${r.downloadUrl}`);
      } catch (error) {
        return projectError(error);
      }
    },
  );

  tool(
    "jorgtech_page_publish",
    {
      title: "Publikasikan halaman",
      description:
        "Menerbitkan hasil HTML ke URL publik /p/<slug> (bisa dibuka siapa pun yang punya link, tidak diindeks mesin pencari). " +
        "Tindakan publik: tanyakan dan dapatkan persetujuan pengguna dulu. Halaman berjalan dalam sandbox (tidak bisa mengakses dashboard). Gratis.",
      inputSchema: { hasil_id: z.string().trim().min(1).max(80).describe("Id hasil HTML.") },
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: true },
    },
    async ({ hasil_id }: any) => {
      if (!projectsEnabled()) return reply(STORAGE_OFF, true);
      try {
        const { result, url } = await publishResult(hasil_id);
        return reply(`Dipublikasikan: "${result.title}" → ${url}\nCabut kapan saja dengan jorgtech_page_unpublish.`);
      } catch (error) {
        return projectError(error);
      }
    },
  );

  tool(
    "jorgtech_page_unpublish",
    {
      title: "Cabut publikasi halaman",
      description: "Mencabut URL publik sebuah halaman HTML; link lama langsung tidak bisa dibuka. Gratis.",
      inputSchema: { hasil_id: z.string().trim().min(1).max(80).describe("Id hasil HTML.") },
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    },
    async ({ hasil_id }: any) => {
      if (!projectsEnabled()) return reply(STORAGE_OFF, true);
      try {
        const r = await unpublishResult(hasil_id);
        return reply(`Publikasi "${r.title}" dicabut.`);
      } catch (error) {
        return projectError(error);
      }
    },
  );

  tool(
    "jorgtech_team_plan",
    {
      title: "Rencana tim dari Direktur",
      description:
        "Menyusun RENCANA tim untuk tugas besar: Direktur kategori (dipilih otomatis dari tugas, atau isi `direktur`, mis. mahesa untuk Video, " +
        "prabu untuk Pemasaran) membagi tugas jadi langkah berurutan: agen per langkah, input, output, perkiraan biaya (render/generate di alat " +
        "pengguna), dan brief tiap langkah. Tim favorit proyek diutamakan, tapi semua agen tetap bisa dipakai. `buat_tugas: true` + `proyek` " +
        "langsung membuat tugas di papan proyek. Gratis (0 kredit Jorgtech). Contoh: {tugas: 'video iklan webinar 30 detik 9:16', proyek: 'Webinar AI', buat_tugas: true}.",
      inputSchema: {
        tugas: z.string().trim().min(1).max(4000).describe("Tugas besar dari pengguna beserta konteksnya."),
        direktur: z.string().trim().max(60).optional().describe("Opsional: nama/id Direktur. Kosongkan untuk dipilih otomatis."),
        proyek: z.string().trim().max(120).optional().describe("Opsional: id/nama proyek (tim favorit, generator media, dan papan tugas)."),
        buat_tugas: z.boolean().optional().describe("true = buat satu tugas per langkah di papan proyek (butuh `proyek`)."),
      },
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
    },
    async ({ tugas, direktur, proyek, buat_tugas }: any) => {
      if (direktur && !findAgent(direktur)) return reply(`Agen "${direktur}" tidak ditemukan. Cek dengan jorgtech_list_agents.`, true);
      let project: Project | undefined;
      try {
        project = await projectFor(proyek);
      } catch (error) {
        return projectError(error);
      }
      if (proyek && !project) {
        return reply(projectsEnabled() ? `Proyek "${proyek}" tidak ditemukan.` : STORAGE_OFF, true);
      }
      const plan = buildTeamPlan(tugas, { director: direktur, project });
      let taskIds: string[] | undefined;
      if (buat_tugas && plan.steps.length) {
        if (!project) return reply("`buat_tugas` butuh `proyek` (id atau nama).", true);
        try {
          const { tasks } = await createTasks(
            project.id,
            [
              ...plan.steps.map((st) => ({
                title: `${st.no}. ${st.stage.label}: ${st.agent.name}`,
                agentId: st.agent.id,
                brief: `${st.message}\n\nPerkiraan biaya: ${st.biaya}`,
                planId: plan.id,
                order: st.no,
              })),
              {
                title: `${plan.steps.length + 1}. Review & simpan: ${plan.director.name}`,
                agentId: plan.director.id,
                brief: `Review semua hasil rencana ${plan.id} terhadap kriteria lolos, simpan hasil final, lalu laporkan.`,
                planId: plan.id,
                order: plan.steps.length + 1,
              },
            ],
            "mcp",
          );
          taskIds = tasks.map((t) => t.id);
        } catch (error) {
          return projectError(error);
        }
      }
      const created = taskIds ? `\n\n**${taskIds.length} tugas dibuat di papan proyek "${project!.name}"** (status antre): ${taskIds.map((id) => `\`${id}\``).join(", ")}.` : "";
      return reply(teamPlanText(plan, { project, taskIds }) + created, false, plan.director.id);
    },
  );

  tool(
    "jorgtech_task_create",
    {
      title: "Tambah tugas ke papan proyek",
      description:
        "Menambah tugas ke papan proyek Jorgtech (status awal antre) supaya pemilik bisa memantau progres di dashboard. " +
        "Contoh: {proyek: 'Webinar AI', judul: 'Naskah iklan 30 dtk', agen: 'elang'}. Gratis.",
      inputSchema: {
        proyek: z.string().trim().min(1).max(120).describe("Id atau nama proyek."),
        judul: z.string().trim().min(1).max(160).describe("Judul tugas."),
        agen: z.string().trim().max(60).optional().describe("Nama atau id agen penanggung jawab."),
        brief: z.string().trim().max(6000).optional().describe("Instruksi/brief singkat tugas."),
      },
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
    },
    async ({ proyek, judul, agen, brief: note }: any) => {
      if (!projectsEnabled()) return reply(STORAGE_OFF, true);
      const a = agen ? findAgent(agen) : undefined;
      if (agen && !a) return reply(`Agen "${agen}" tidak ditemukan. Cek dengan jorgtech_list_agents.`, true);
      try {
        const { project, tasks } = await createTasks(proyek, [{ title: judul, agentId: a?.id, brief: note }], "mcp");
        return reply(`Tugas dibuat di proyek "${project.name}": "${tasks[0].title}" (id \`${tasks[0].id}\`, antre).\n\n${JSON.stringify(taskJson(tasks[0]), null, 2)}`);
      } catch (error) {
        return projectError(error);
      }
    },
  );

  tool(
    "jorgtech_task_list",
    {
      title: "Papan tugas proyek",
      description:
        "Daftar tugas satu proyek per status (antre, proses, selesai, gagal) dengan agen, catatan, dan hasil terkait. Contoh: {proyek: 'Webinar AI', status: 'proses'}. Gratis.",
      inputSchema: {
        proyek: z.string().trim().min(1).max(120).describe("Id atau nama proyek."),
        status: z.enum(TASK_STATUSES).optional().describe("Saring per status."),
      },
      annotations: READ_ONLY,
    },
    async ({ proyek, status }: any) => {
      if (!projectsEnabled()) return reply(STORAGE_OFF, true);
      try {
        const p = findProject(await listProjects(), proyek);
        if (!p) return reply(`Proyek "${proyek}" tidak ditemukan.`, true);
        const all = p.tasks ?? [];
        const items = all.filter((t) => !status || t.status === status).sort((x, y) => (x.order ?? 999) - (y.order ?? 999));
        const ringkasan = Object.fromEntries(TASK_STATUSES.map((s) => [s, all.filter((t) => t.status === s).length]));
        return reply(JSON.stringify({ proyek: { id: p.id, nama: p.name }, ringkasan, tugas: items.map(taskJson) }, null, 2));
      } catch (error) {
        return projectError(error);
      }
    },
  );

  tool(
    "jorgtech_task_move",
    {
      title: "Pindahkan tugas",
      description:
        "Mengubah status tugas: antre → proses → selesai/gagal (boleh kembali ke antre untuk diulang). Sertakan `catatan` (alasan gagal, " +
        "revisi, ringkasan) dan `hasil_id` bila ada. Menyimpan hasil dengan jorgtech_save_result + tugas_id otomatis memindahkan tugas ke selesai. " +
        "Contoh: {tugas_id: 'task_...', status: 'gagal', catatan: 'render gagal: font tidak ada'}. Gratis.",
      inputSchema: {
        tugas_id: z.string().trim().min(1).max(60).describe("Id tugas dari jorgtech_task_list."),
        status: z.enum(TASK_STATUSES).describe("Status baru."),
        catatan: z.string().trim().max(1000).optional().describe("Catatan: alasan gagal, revisi, atau ringkasan hasil."),
        hasil_id: z.string().trim().max(60).optional().describe("Id hasil di proyek yang terkait tugas ini."),
        proyek: z.string().trim().max(120).optional().describe("Opsional: id/nama proyek (mempercepat pencarian)."),
      },
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    },
    async ({ tugas_id, status, catatan, hasil_id, proyek }: any) => {
      if (!projectsEnabled()) return reply(STORAGE_OFF, true);
      try {
        const { project, task } = await updateTask(tugas_id, { status, note: catatan, resultId: hasil_id }, proyek);
        const left = (project.tasks ?? []).filter((t) => t.status === "antre" || t.status === "proses").length;
        return reply(`Tugas "${task.title}" → ${TASK_STATUS_LABEL[task.status]}. Sisa tugas belum selesai di "${project.name}": ${left}.\n\n${JSON.stringify(taskJson(task), null, 2)}`);
      } catch (error) {
        return projectError(error);
      }
    },
  );

  tool(
    "jorgtech_get_skill",
    {
      title: "Ambil skill terkunci",
      description:
        "Mengembalikan isi skill yang dirujuk job desk agen, pada versi TERKUNCI (commit SHA tertentu), beserta sumber, lisensi, dan " +
        "status boleh_komersial. Tanpa `bagian`: isi utama + daftar bagian; dengan `bagian`: satu file (mis. prompts/01-flat-vector.md) " +
        "atau satu heading. Skill berlisensi tidak jelas tidak disalin: kamu diberi URL GitHub pada commit terkunci. Gratis.",
      inputSchema: {
        nama: z.string().trim().min(1).max(80).describe("Nama/id skill dari job desk, mis. gh-hyperframes, copywriting, gh-mg-styles-15."),
        bagian: z.string().trim().max(200).optional().describe("Opsional: path file atau judul heading di dalam skill."),
      },
      annotations: READ_ONLY,
    },
    async ({ nama, bagian }: any) => {
      const res = getSkillText(nama, bagian);
      return reply(res.text, !res.ok);
    },
  );

  tool(
    "jorgtech_media_kit",
    {
      title: "Panduan generate media",
      description:
        "Panduan membuat video, gambar, suara, atau musik dengan alat milik pengguna di komputernya: bawaan Google Flow lewat server MCP Flow " +
        "(video & gambar), narasi Flow (suara), Epidemic Sound (musik); alternatif Higgsfield, Kling, Runway, Midjourney, ElevenLabs, Edge TTS. " +
        "Memakai preferensi proyek bila `proyek` diisi. Server Jorgtech tidak membuat media dan tidak memotong kredit; biaya alat pengguna " +
        "(mis. kredit Google) wajib ditunjukkan dan disetujui pengguna dulu.",
      inputSchema: {
        jenis: z.enum(["video", "gambar", "suara", "musik"]).describe("Jenis media."),
        generator: z.string().trim().max(40).optional().describe("Opsional: id generator (mis. google-flow, higgsfield, kling, runway, midjourney, edge-tts, elevenlabs)."),
        proyek: proyekArg,
      },
      annotations: READ_ONLY,
    },
    async ({ jenis, generator, proyek }: any) => {
      let pref: Project["generator"];
      if (proyek && projectsEnabled()) pref = findProject(await listProjects(), proyek)?.generator;
      return reply(mediaKitText(jenis, generator, pref));
    },
  );

  tool(
    "jorgtech_render_kit",
    {
      title: "Kit render video (di komputer pengguna)",
      description:
        "Kontrak render Jorgtech (HTML mandiri + window.renderFrame(t) + window.ready + window.VIDEO), skrip render.mjs (Playwright + ffmpeg, " +
        "blokir jaringan, cek determinisme, contact sheet), dan template 9:16. Render dilakukan DI KOMPUTER PENGGUNA oleh kamu (klien AI) " +
        "dengan eksekusi kode; server Jorgtech tidak merender dan tidak memotong kredit. Tanpa `bagian`: semuanya.",
      inputSchema: {
        bagian: z.enum(["kontrak", "skrip", "template"]).optional().describe("Opsional: hanya kontrak, skrip, atau template."),
      },
      annotations: READ_ONLY,
    },
    async ({ bagian }: any) => reply(renderKitText(bagian)),
  );

  tool(
    "jorgtech_server_info",
    {
      title: "Info server Jorgtech",
      description: "Versi server dan brief, daftar tool yang terdaftar beserta fungsinya, dan changelog terbaru. Gratis.",
      annotations: READ_ONLY,
    },
    async () =>
      reply(
        JSON.stringify(
          {
            server: "jorgtech",
            versi_server: SERVER_VERSION,
            versi_brief: BRIEF_VERSION,
            biaya_jorgtech_jalur_mcp: 0,
            penyimpanan_proyek: await storageStatus(),
            jumlah_tool: MCP_TOOLS.length,
            catatan_klien: TOOL_CACHE_NOTE,
            tools: MCP_TOOLS.map((t) => ({ name: t.name, group: t.group, summary: t.summary, mengembalikan_brief: Boolean(t.brief) })),
            changelog: CHANGELOG.slice(0, 3),
          },
          null,
          2,
        ),
      ),
  );

  // Registry harus sama persis dengan katalog: brief tidak boleh menyebut tool yang tidak terdaftar.
  const missing = MCP_TOOL_NAMES.filter((n) => !registered.includes(n));
  if (missing.length) throw new Error(`Tool di katalog belum terdaftar: ${missing.join(", ")}`);

  return server;
}

/** Nama tool yang benar-benar terdaftar (untuk tes sinkronisasi). */
export const REGISTERED_TOOL_NAMES = MCP_TOOL_NAMES;
