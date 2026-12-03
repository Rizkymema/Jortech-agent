"use client";

import { useState } from "react";
import { Check, ChevronDown, Copy } from "lucide-react";
import { cn } from "@/lib/utils";

/** Tool yang benar-benar tersedia di server MCP (src/lib/mcp-server.ts). */
const GROUPS: { name: string; tools: [string, string][] }[] = [
  {
    name: "Tim AI",
    tools: [
      ["jorgtech_kerjakan", "Pilih agen yang cocok (atau sebut namanya) dan ambil brief kerjanya; AI-mu yang mengerjakan"],
      ["jorgtech_list_agents", "Cari agen berdasarkan kata kunci atau kategori"],
      ["jorgtech_ask_agent", "Brief kerja satu agen tertentu dengan id-nya"],
    ],
  },
  {
    name: "Proyek",
    tools: [
      ["jorgtech_project_list", "Daftar proyek di dashboard dan hasil di dalamnya"],
      ["jorgtech_project_create", "Buat proyek (folder hasil) baru"],
      ["jorgtech_save_result", "Simpan hasil final (HTML, dokumen, tabel, gambar) ke folder proyek"],
    ],
  },
  {
    name: "Alat & studio",
    tools: [
      ["jorgtech_list_tools", "Daftar alat cepat beserta kolom isiannya"],
      ["jorgtech_run_tool", "Instruksi alat cepat: caption, deskripsi produk, hook iklan, dst."],
      ["jorgtech_campaign", "Brief Studio Kampanye untuk rencana kampanye"],
      ["jorgtech_storyboard", "Brief Studio Sinema untuk storyboard 6 shot"],
    ],
  },
];

type Client = { id: string; label: string; intro: string; snippets: { label: string; code: string }[] };

function clientsFor(endpoint: string): Client[] {
  const json = (value: unknown) => JSON.stringify(value, null, 2);
  const origin = endpoint.replace(/\/api\/mcp\/?$/, "");
  return [
    {
      id: "oauth",
      label: "Gemini & web",
      intro:
        "Gemini, ChatGPT, claude.ai, dan aplikasi lain yang mewajibkan OAuth: cukup masukkan URL server. Aplikasi akan membuka halaman izin Jorgtech; ketik MCP_API_KEY lalu klik Izinkan. Bila aplikasi meminta data OAuth manual, pakai isian kedua.",
      snippets: [
        { label: "URL server MCP", code: endpoint },
        {
          label: "Isian OAuth manual (bila diminta)",
          code: [
            `Client ID:          jorgtech`,
            `Client secret:      <MCP_API_KEY>`,
            `Authorization URL:  ${origin}/api/oauth/authorize`,
            `Token URL:          ${origin}/api/oauth/token`,
            `Scope:              mcp`,
          ].join("\n"),
        },
      ],
    },
    {
      id: "code",
      label: "Claude Code",
      intro: "Jalankan satu perintah di terminal, lalu cek dengan `claude mcp list`.",
      snippets: [
        {
          label: "Perintah",
          code: `claude mcp add --transport http jorgtech ${endpoint} --header "Authorization: Bearer <MCP_API_KEY>"`,
        },
      ],
    },
    {
      id: "desktop",
      label: "Claude Desktop",
      intro:
        "Claude Desktop memakai jembatan mcp-remote untuk server dengan Bearer token (perlu Node.js). Tempel ke claude_desktop_config.json (Settings → Developer → Edit Config), lalu mulai ulang Claude Desktop.",
      snippets: [
        {
          label: "claude_desktop_config.json",
          code: json({
            mcpServers: {
              jorgtech: {
                command: "npx",
                args: ["-y", "mcp-remote", endpoint, "--header", "Authorization:${JORGTECH_AUTH}"],
                env: { JORGTECH_AUTH: "Bearer <MCP_API_KEY>" },
              },
            },
          }),
        },
      ],
    },
    {
      id: "other",
      label: "Cursor & lainnya",
      intro: "Klien MCP yang mendukung URL + header (Cursor, Windsurf, VS Code, dan lain-lain) memakai bentuk berikut.",
      snippets: [
        {
          label: "mcp.json",
          code: json({
            mcpServers: {
              jorgtech: { url: endpoint, headers: { Authorization: "Bearer <MCP_API_KEY>" } },
            },
          }),
        },
      ],
    },
  ];
}

export function McpGuide({ endpoint }: { endpoint: string }) {
  const [open, setOpen] = useState<string | null>(GROUPS[0].name);
  const [clientId, setClientId] = useState("oauth");
  const clients = clientsFor(endpoint);
  const client = clients.find((c) => c.id === clientId) ?? clients[0];
  const total = GROUPS.reduce((s, g) => s + g.tools.length, 0);

  return (
    <div className="mt-10 grid gap-6 lg:grid-cols-2">
      <section>
        <h3 className="text-[18px] text-white">Sambungkan dari klien MCP</h3>
        <div role="tablist" aria-label="Klien MCP" className="mt-4 grid grid-cols-2 gap-1 rounded-xl border border-white/10 bg-white/[0.03] p-1 sm:grid-cols-4">
          {clients.map((c) => (
            <button
              key={c.id}
              role="tab"
              aria-selected={c.id === clientId}
              onClick={() => setClientId(c.id)}
              className={cn(
                "rounded-lg px-3 py-2 text-[13px] transition",
                c.id === clientId ? "bg-white text-black" : "text-soft hover:text-white",
              )}
            >
              {c.label}
            </button>
          ))}
        </div>
        <p className="mt-4 text-[13.5px] leading-relaxed text-muted">{client.intro}</p>
        {client.snippets.map((s) => (
          <CodeBlock key={s.label} label={s.label} code={s.code} />
        ))}
        <p className="mt-4 text-[12.5px] leading-relaxed text-muted">
          Ganti <code className="rounded bg-white/[0.06] px-1 py-0.5 font-mono text-[11.5px] text-sky">&lt;MCP_API_KEY&gt;</code> dengan kunci
          yang kamu pasang di server. Koneksi OAuth berlaku 90 hari dan diperbarui otomatis; ganti MCP_API_KEY untuk mencabut semua koneksi.
        </p>
      </section>

      <section>
        <h3 className="text-[18px] text-white">
          Tools yang tersedia <span className="text-muted">· {total} tools</span>
        </h3>
        <div className="mt-4 divide-y divide-white/[0.06] overflow-hidden rounded-2xl border border-white/[0.07]">
          {GROUPS.map((g) => {
            const isOpen = open === g.name;
            return (
              <div key={g.name}>
                <button
                  onClick={() => setOpen(isOpen ? null : g.name)}
                  aria-expanded={isOpen}
                  className="flex w-full items-center justify-between px-4 py-3.5 text-left text-[14px] text-white hover:bg-white/[0.03]"
                >
                  <span>
                    {g.name} <span className="ml-1 text-[12px] text-muted">{g.tools.length}</span>
                  </span>
                  <ChevronDown className={cn("size-4 text-muted transition", isOpen && "rotate-180")} />
                </button>
                {isOpen && (
                  <ul className="space-y-2 px-4 pb-4">
                    {g.tools.map(([name, desc]) => (
                      <li key={name}>
                        <code className="rounded bg-white/[0.06] px-1.5 py-0.5 font-mono text-[12px] text-sky">{name}</code>
                        <div className="mt-0.5 text-[12.5px] text-muted">{desc}</div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })}
        </div>
        <p className="mt-3 text-[12.5px] leading-relaxed text-muted">
          Lewat MCP, Jorgtech hanya memberi brief agen dan skill. Claude/AI-mu yang mengerjakan dan membuat filenya, memakai kuota AI-mu
          sendiri: kredit Jorgtech tidak terpakai.
        </p>
      </section>
    </div>
  );
}

function CodeBlock({ label, code }: { label: string; code: string }) {
  const [done, setDone] = useState(false);
  return (
    <div className="mt-3">
      <div className="mb-1.5 flex items-center justify-between text-[12px] text-muted">
        <span>{label}</span>
        <button
          onClick={() => {
            void navigator.clipboard?.writeText(code).then(() => {
              setDone(true);
              window.setTimeout(() => setDone(false), 1400);
            });
          }}
          className="flex items-center gap-1 rounded-md px-1.5 py-0.5 hover:bg-white/10 hover:text-white"
          aria-label={`Salin ${label}`}
        >
          {done ? <Check className="size-3.5 text-emerald-300" /> : <Copy className="size-3.5" />} {done ? "Tersalin" : "Salin"}
        </button>
      </div>
      <pre className="overflow-x-auto rounded-xl border border-white/10 bg-black/50 p-3 font-mono text-[12px] leading-relaxed text-soft">{code}</pre>
    </div>
  );
}
