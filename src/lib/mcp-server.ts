import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { aiModel, hasAiCredentials } from "./ai-config";
import { findAgent, routeAgent } from "./agent-router";
import { AiError, generateText, type Generated } from "./ai-server";
import { agents, tools, type ToolDef } from "./data";
import { MODELS, estimateCredits, modelLabel } from "./models";
import { site } from "./site";
import { skillsForAgent } from "./skills";

/**
 * Server MCP Jorgtech. Dibuat per permintaan (stateless) oleh app/api/mcp/route.ts.
 *
 * Hanya tool yang benar-benar bisa dijalankan di server: agen, alat cepat, dan studio teks.
 * Data yang tersimpan di browser (proyek, berkas, saldo kredit) tidak terjangkau dari server,
 * jadi tidak ditawarkan sebagai tool.
 */

const agentIds = agents.map((a) => a.id) as [string, ...string[]];
const aiTools = tools.filter((t) => t.kind === "ai");
const toolIds = aiTools.map((t) => t.id) as [string, ...string[]];
const modelIds = MODELS.map((m) => m.id) as [string, ...string[]];

const modelArg = z
  .enum(modelIds)
  .optional()
  .describe("Model Claude yang dipakai. Kosongkan untuk model bawaan server. Lihat jorgtech_models.");

function reply(text: string, isError = false) {
  return { content: [{ type: "text" as const, text }], ...(isError ? { isError: true } : {}) };
}

/** Hasil + baris biaya (model, kredit, token) untuk jawaban live. */
function withCost(g: Generated): string {
  if (!g.usage) return g.text;
  const u = g.usage;
  return `${g.text}\n\n---\nModel: ${modelLabel(u.model)} · ${u.credits} kredit (${u.inputTokens} token masuk, ${u.outputTokens} keluar)`;
}

async function run(persona: string, content: string, model: string | undefined, signal: AbortSignal) {
  try {
    return reply(withCost(await generateText({ persona, content, model, signal })));
  } catch (error) {
    if (error instanceof AiError) return reply(error.message, true);
    console.error("[mcp]", error);
    return reply("Terjadi kesalahan di server Jorgtech.", true);
  }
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

export function createJorgtechMcpServer(): McpServer {
  const server = new McpServer(
    { name: "jorgtech", version: "1.0.0" },
    {
      instructions:
        `${site.name}: tim ${agents.length} agen AI untuk bisnis (pemasaran, iklan, konten, video, desain, pengembangan, keuangan, SDM, ` +
        "penjualan, operasional, properti, kesehatan, asuransi, pelatihan, kuliner, konstruksi, ekspor). " +
        "Untuk tugas bisnis atau kreatif apa pun, panggil jorgtech_kerjakan dengan tugas pengguna: bila pengguna menyebut nama agen " +
        "(mis. 'pakai Lingga'), isi `agent`; bila tidak, server memilih agen yang paling cocok otomatis. " +
        "Sampaikan hasilnya apa adanya, termasuk siapa yang mengerjakan dan baris biaya (model dan kredit). " +
        "Bila hasil berisi satu file HTML lengkap (```html), tampilkan sebagai artifact/pratinjau atau simpan sebagai file .html bila kamu bisa; " +
        "bila hasil berupa dokumen (diawali # judul), tawarkan menyimpannya sebagai file (.md/.docx/.pdf) bila kamu bisa. " +
        "Tool lain: jorgtech_list_agents (cari agen), jorgtech_run_tool, jorgtech_campaign, jorgtech_storyboard, jorgtech_models.",
    },
  );

  // Setiap agen juga tersedia sebagai prompt MCP: di Claude Code muncul sebagai /mcp__jorgtech__<id>.
  for (const a of agents) {
    server.registerPrompt(
      a.id,
      {
        title: `${a.name} — ${a.role}`,
        description: a.description,
        argsSchema: { tugas: z.string().describe(`Tugas untuk ${a.name}, mis. "${a.starters[0]}"`) },
      },
      ({ tugas }) => ({
        messages: [
          {
            role: "user" as const,
            content: {
              type: "text" as const,
              text:
                `Panggil tool jorgtech_ask_agent dengan agent "${a.id}" untuk tugas berikut, lengkapi message dengan konteks penting ` +
                `dari percakapan ini, lalu sampaikan hasil ${a.name} apa adanya (termasuk baris biaya).\n\nTugas: ${tugas}`,
            },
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
      annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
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
        "Serahkan tugas bisnis atau kreatif ke tim AI Jorgtech. Bila pengguna menyebut agen (nama atau id, mis. 'Lingga'), isi `agent`. " +
        "Bila tidak, kosongkan `agent`: server memilih agen paling cocok dari kata kunci tugas (mis. landing page → Pembuat Landing Page, " +
        "iklan Meta → Media Buyer Meta Ads, gaji karyawan → Spesialis Payroll). Hasil menyebut siapa yang mengerjakan dan biayanya.",
      inputSchema: {
        tugas: z.string().trim().min(1).max(12_000).describe("Tugas lengkap dari pengguna beserta konteks pentingnya."),
        agent: z.string().trim().max(60).optional().describe("Nama atau id agen bila pengguna menyebutnya. Kosongkan untuk dipilih otomatis."),
        model: modelArg,
      },
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: true },
    },
    async ({ tugas, agent: requested, model }, extra) => {
      let chosen = requested ? findAgent(requested) : undefined;
      if (requested && !chosen) {
        return reply(`Agen "${requested}" tidak ditemukan. Pakai jorgtech_list_agents untuk mencari nama yang benar, atau kosongkan agent.`, true);
      }
      let note: string;
      if (chosen) {
        note = `Dikerjakan oleh **${chosen.name}** (${chosen.role}), sesuai permintaan.`;
      } else {
        const route = routeAgent(tugas);
        chosen = route.agent;
        const alt = route.alternatives.length ? ` Alternatif: ${route.alternatives.map((a) => `${a.name} (${a.role})`).join(", ")}.` : "";
        note = route.explicit
          ? `Dikerjakan oleh **${chosen.name}** (${chosen.role}), disebut di tugas.`
          : `Dikerjakan oleh **${chosen.name}** (${chosen.role}), dipilih otomatis karena: ${route.reasons.join(", ")}.${alt}`;
      }
      const result = await run(`agent:${chosen.id}`, tugas, model, extra.signal);
      return result.isError ? result : reply(`${note}\n\n${result.content[0].text}`);
    },
  );

  server.registerTool(
    "jorgtech_ask_agent",
    {
      title: "Beri tugas ke agen AI",
      description:
        "Memberi satu tugas atau pertanyaan ke satu anggota Tim AI (mis. rani untuk riset pasar, kiki untuk konten, iko untuk iklan) " +
        "dan mengembalikan jawabannya. Memakai kuota Claude milik server.",
      inputSchema: {
        agent: z.enum(agentIds).describe("Id agen dari jorgtech_list_agents, mis. rani, kiki, iko."),
        message: z.string().trim().min(1).max(12_000).describe("Tugas atau pertanyaan untuk agen, dalam bahasa Indonesia atau bahasa lain."),
        model: modelArg,
      },
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: true },
    },
    async ({ agent, message, model }, extra) => run(`agent:${agent}`, message, model, extra.signal),
  );

  server.registerTool(
    "jorgtech_list_tools",
    {
      title: "Daftar alat cepat",
      description: "Daftar alat cepat berbasis AI (caption, deskripsi produk, hook iklan, dst.) beserta kolom isian yang dibutuhkan.",
      annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    },
    async () => reply(JSON.stringify(aiTools.map(describeTool), null, 2)),
  );

  server.registerTool(
    "jorgtech_run_tool",
    {
      title: "Jalankan alat cepat",
      description:
        "Menjalankan satu alat cepat berbasis AI. Isi `inputs` dengan nama kolom dari jorgtech_list_tools, " +
        'mis. {"produk": "Sambal roa botol 200gr", "gaya": "Santai"}.',
      inputSchema: {
        tool: z.enum(toolIds).describe("Id alat dari jorgtech_list_tools."),
        inputs: z.record(z.string(), z.string()).describe("Nilai tiap kolom, kuncinya nama kolom."),
        model: modelArg,
      },
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: true },
    },
    async ({ tool, inputs, model }, extra) => {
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
      return run(`tool:${tool}`, content, model, extra.signal);
    },
  );

  server.registerTool(
    "jorgtech_campaign",
    {
      title: "Rencana kampanye pemasaran",
      description: "Menyusun rencana kampanye dari brief: ide besar, audiens, hook, copy iklan, dan kalender konten.",
      inputSchema: {
        product: z.string().trim().min(1).max(2000).describe("Produk atau bisnis yang dipromosikan."),
        audience: z.string().trim().max(1000).optional().describe("Target audiens. Kosongkan agar dipilihkan yang paling cocok."),
        goal: z.string().trim().max(100).default("Penjualan").describe("Tujuan: Penjualan, Awareness, Leads, atau Launching produk."),
        budget: z.string().trim().max(50).default("3.000.000").describe("Budget dalam rupiah, mis. 3.000.000."),
        channels: z.array(z.string().trim().max(50)).max(8).default(["Instagram", "TikTok"]).describe("Kanal, mis. Instagram, TikTok, WhatsApp."),
        model: modelArg,
      },
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: true },
    },
    async ({ product, audience, goal, budget, channels, model }, extra) =>
      run(
        "studio:marketing",
        [
          `Produk/bisnis: ${product}`,
          `Target audiens: ${audience || "(tentukan yang paling cocok)"}`,
          `Tujuan kampanye: ${goal}`,
          `Budget: Rp ${budget}`,
          `Kanal: ${channels.join(", ") || "(sarankan)"}`,
        ].join("\n"),
        model,
        extra.signal,
      ),
  );

  server.registerTool(
    "jorgtech_storyboard",
    {
      title: "Storyboard video",
      description: "Menyusun storyboard 6 shot (visual, kamera, durasi, suara) dari satu logline.",
      inputSchema: {
        logline: z.string().trim().min(1).max(2000).describe("Ide cerita dalam satu atau dua kalimat."),
        genre: z.string().trim().max(60).default("Iklan produk").describe("Iklan produk, Drama, Aksi, Dokumenter, Horor, atau Komedi."),
        mood: z.string().trim().max(60).default("Hangat").describe("Hangat, Misterius, Energik, Melankolis, atau Epik."),
        format: z.string().trim().max(60).default("Sinema 2.39:1").describe("Sinema 2.39:1, Landscape 16:9, atau Vertikal 9:16."),
        model: modelArg,
      },
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: true },
    },
    async ({ logline, genre, mood, format, model }, extra) =>
      run("studio:cinema", `Logline: ${logline}\nGenre: ${genre}\nMood: ${mood}\nFormat: ${format}`, model, extra.signal),
  );

  server.registerTool(
    "jorgtech_models",
    {
      title: "Model dan biaya",
      description:
        "Daftar model Claude yang bisa dipilih beserta harga API dan perkiraan kredit per jawaban, model bawaan server, " +
        "dan apakah server memakai Claude sungguhan (live) atau jawaban contoh (demo). 1 kredit = Rp100.",
      annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    },
    async () =>
      reply(
        JSON.stringify(
          {
            mode: hasAiCredentials() ? "live" : "demo",
            defaultModel: aiModel(),
            note: "Perkiraan untuk jawaban ±1.200 token masuk dan 1.500 token keluar. Biaya sebenarnya ada di akhir tiap hasil.",
            models: MODELS.map((m) => ({
              id: m.id,
              label: m.label,
              tagline: m.tagline,
              inputUsdPerMTok: m.inputPerMTok,
              outputUsdPerMTok: m.outputPerMTok,
              approxCreditsPerAnswer: estimateCredits(m.id),
            })),
          },
          null,
          2,
        ),
      ),
  );

  return server;
}
