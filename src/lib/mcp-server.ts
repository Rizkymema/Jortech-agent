import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { findAgent, routeAgent } from "./agent-router";
import { agents, tools, type Agent, type ToolDef } from "./data";
import { getSystemPrompt } from "./personas";
import { site } from "./site";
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

function reply(text: string, isError = false) {
  return { content: [{ type: "text" as const, text }], ...(isError ? { isError: true } : {}) };
}

const HOW_TO =
  "Kerjakan tugas ini SENDIRI sekarang, memakai peran dan pedoman di bawah. Server Jorgtech tidak menjalankan AI untuk tool ini " +
  "(tidak memakai kredit Jorgtech): hasilnya dibuat olehmu dengan kemampuanmu sendiri. Buat hasil nyata (file, artifact, kode) bila bisa. " +
  "Jangan memanggil tool Jorgtech lagi untuk tugas yang sama; panggil lagi hanya untuk bagian lain yang butuh agen berbeda.";

/** Brief kerja untuk AI pemanggil: tugas + peran lengkap. */
function brief(persona: string, heading: string, task: string, note?: string): string {
  const system = getSystemPrompt(persona, "mcp");
  if (!system) return "";
  return [`# Brief kerja: ${heading}`, note ?? "", HOW_TO, `## Tugas\n${task}`, `## Peran & pedoman\n${system}`].filter(Boolean).join("\n\n");
}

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

const READ_ONLY = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false } as const;

export function createJorgtechMcpServer(): McpServer {
  const server = new McpServer(
    { name: "jorgtech", version: "2.0.0" },
    {
      instructions:
        `${site.name}: tim ${agents.length} agen AI untuk bisnis (pemasaran, iklan, konten, video, desain, pengembangan, keuangan, SDM, ` +
        "penjualan, operasional, properti, kesehatan, asuransi, pelatihan, kuliner, konstruksi, ekspor). " +
        "Untuk tugas bisnis atau kreatif apa pun, panggil jorgtech_kerjakan dengan tugas pengguna: bila pengguna menyebut nama agen " +
        "(mis. 'pakai Lingga'), isi `agent`; bila tidak, server memilih agen yang paling cocok. Tool ini mengembalikan BRIEF KERJA " +
        "(peran, skill, format hasil), bukan jawaban jadi: kamu yang mengerjakan tugasnya sendiri dengan peran itu, dan sebisa mungkin " +
        "menghasilkan file/artifact/proyek nyata. Server Jorgtech tidak memakai kredit untuk ini. " +
        "Tool lain: jorgtech_list_agents (cari agen), jorgtech_ask_agent (brief agen tertentu), jorgtech_run_tool, jorgtech_campaign, jorgtech_storyboard.",
    },
  );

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
            content: { type: "text" as const, text: brief(`agent:${a.id}`, agentHeading(a), tugas) },
          },
        ],
      }),
    );
  }

  server.registerTool(
    "jorgtech_list_agents",
    {
      title: "Daftar agen AI",
      description:
        `Daftar ${agents.length} anggota Tim AI beserta peran, kategori, keahlian, dan skill. Pakai id-nya di jorgtech_ask_agent. ` +
        "Isi `query` atau `category` untuk menyaring (mis. query 'iklan meta' atau category 'Keuangan').",
      inputSchema: {
        query: z.string().trim().max(100).optional().describe("Kata kunci: nama, peran, atau keahlian."),
        category: z.string().trim().max(60).optional().describe("Kategori, mis. Iklan, Video, Keuangan, SDM, Kesehatan."),
      },
      annotations: READ_ONLY,
    },
    async ({ query, category }) => {
      const q = query?.toLowerCase();
      const cat = category?.toLowerCase();
      const list = agents.filter(
        (a) =>
          (!cat || a.category.toLowerCase() === cat) &&
          (!q || `${a.name} ${a.role} ${a.description} ${a.skills.join(" ")}`.toLowerCase().includes(q)),
      );
      if (!list.length) return reply("Tidak ada agen yang cocok. Coba kata kunci lain atau kosongkan filter.");
      return reply(
        JSON.stringify(
          list.map((a) => ({
            id: a.id,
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

  server.registerTool(
    "jorgtech_kerjakan",
    {
      title: "Kerjakan tugas dengan tim AI",
      description:
        "Pilih agen Jorgtech yang tepat untuk tugas bisnis/kreatif dan kembalikan brief kerjanya (peran, skill, format hasil). " +
        "Bila pengguna menyebut agen (nama atau id, mis. 'Lingga'), isi `agent`; bila tidak, agen dipilih dari kata kunci tugas " +
        "(mis. landing page → Pembuat Landing Page, iklan Meta → Media Buyer Meta Ads). Setelah itu KAMU yang mengerjakan tugasnya " +
        "dengan brief tersebut dan membuat hasil nyata (file, artifact, kode). Tidak memakai kredit Jorgtech.",
      inputSchema: {
        tugas: z.string().trim().min(1).max(12_000).describe("Tugas lengkap dari pengguna beserta konteks pentingnya."),
        agent: z.string().trim().max(60).optional().describe("Nama atau id agen bila pengguna menyebutnya. Kosongkan untuk dipilih otomatis."),
      },
      annotations: READ_ONLY,
    },
    async ({ tugas, agent: requested }) => {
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
      return reply(brief(`agent:${chosen.id}`, agentHeading(chosen), tugas, `${note} Sebutkan ke pengguna bahwa tugas ini dikerjakan sebagai ${chosen.name}.`));
    },
  );

  server.registerTool(
    "jorgtech_ask_agent",
    {
      title: "Brief agen tertentu",
      description:
        "Mengembalikan brief kerja satu anggota Tim AI (mis. rani untuk riset pasar, kiki untuk konten, iko untuk iklan) untuk tugas yang " +
        "diberikan. Kamu yang mengerjakan tugasnya dengan peran itu. Tidak memakai kredit Jorgtech.",
      inputSchema: {
        agent: z.enum(agentIds).describe("Id agen dari jorgtech_list_agents, mis. rani, kiki, iko."),
        message: z.string().trim().min(1).max(12_000).describe("Tugas atau pertanyaan untuk agen."),
      },
      annotations: READ_ONLY,
    },
    async ({ agent, message }) => {
      const a = agents.find((x) => x.id === agent)!;
      return reply(brief(`agent:${a.id}`, agentHeading(a), message));
    },
  );

  server.registerTool(
    "jorgtech_list_tools",
    {
      title: "Daftar alat cepat",
      description: "Daftar alat cepat (caption, deskripsi produk, hook iklan, dst.) beserta kolom isian yang dibutuhkan.",
      annotations: READ_ONLY,
    },
    async () => reply(JSON.stringify(aiTools.map(describeTool), null, 2)),
  );

  server.registerTool(
    "jorgtech_run_tool",
    {
      title: "Alat cepat",
      description:
        "Mengembalikan instruksi satu alat cepat beserta isian pengguna; kamu yang membuat hasilnya. Isi `inputs` dengan nama kolom " +
        'dari jorgtech_list_tools, mis. {"produk": "Sambal roa botol 200gr", "gaya": "Santai"}. Tidak memakai kredit Jorgtech.',
      inputSchema: {
        tool: z.enum(toolIds).describe("Id alat dari jorgtech_list_tools."),
        inputs: z.record(z.string(), z.string()).describe("Nilai tiap kolom, kuncinya nama kolom."),
      },
      annotations: READ_ONLY,
    },
    async ({ tool, inputs }) => {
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
      return reply(brief(`tool:${tool}`, def.name, content));
    },
  );

  server.registerTool(
    "jorgtech_campaign",
    {
      title: "Rencana kampanye pemasaran",
      description:
        "Brief Studio Kampanye: kamu menyusun rencana kampanye dari brief (ide besar, audiens, hook, copy iklan, kalender konten) dan " +
        "menyimpannya sebagai dokumen. Tidak memakai kredit Jorgtech.",
      inputSchema: {
        product: z.string().trim().min(1).max(2000).describe("Produk atau bisnis yang dipromosikan."),
        audience: z.string().trim().max(1000).optional().describe("Target audiens. Kosongkan agar dipilihkan yang paling cocok."),
        goal: z.string().trim().max(100).default("Penjualan").describe("Tujuan: Penjualan, Awareness, Leads, atau Launching produk."),
        budget: z.string().trim().max(50).default("3.000.000").describe("Budget dalam rupiah, mis. 3.000.000."),
        channels: z.array(z.string().trim().max(50)).max(8).default(["Instagram", "TikTok"]).describe("Kanal, mis. Instagram, TikTok, WhatsApp."),
      },
      annotations: READ_ONLY,
    },
    async ({ product, audience, goal, budget, channels }) =>
      reply(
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
        ),
      ),
  );

  server.registerTool(
    "jorgtech_storyboard",
    {
      title: "Storyboard video",
      description:
        "Brief Studio Sinema: kamu menyusun storyboard 6 shot (visual, kamera, durasi, suara) dari satu logline, lalu membuat gambar/video " +
        "bila punya tool-nya. Tidak memakai kredit Jorgtech.",
      inputSchema: {
        logline: z.string().trim().min(1).max(2000).describe("Ide cerita dalam satu atau dua kalimat."),
        genre: z.string().trim().max(60).default("Iklan produk").describe("Iklan produk, Drama, Aksi, Dokumenter, Horor, atau Komedi."),
        mood: z.string().trim().max(60).default("Hangat").describe("Hangat, Misterius, Energik, Melankolis, atau Epik."),
        format: z.string().trim().max(60).default("Sinema 2.39:1").describe("Sinema 2.39:1, Landscape 16:9, atau Vertikal 9:16."),
      },
      annotations: READ_ONLY,
    },
    async ({ logline, genre, mood, format }) =>
      reply(brief("studio:cinema", "Studio Sinema", `Logline: ${logline}\nGenre: ${genre}\nMood: ${mood}\nFormat: ${format}`)),
  );

  return server;
}
