"use client";

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

const STEPS = [
  { t: "Buka Claude Desktop", d: "Pasang aplikasinya dari claude.ai/download bila belum ada, lalu masuk dengan akunmu." },
  { t: "Masuk ke Settings → Connectors", d: "Klik nama akun di kiri bawah, pilih Settings, lalu tab Connectors." },
  { t: "Tambah konektor kustom", d: "Klik Add custom connector, beri nama \"Jorgtech\", dan tempel URL endpoint di atas." },
  { t: "Izinkan akses", d: "Claude membuka halaman masuk Jorgtech. Masuk, lalu setujui akses untuk workspace yang dipilih." },
  { t: "Mulai bekerja", d: "Di chat baru, minta misalnya \"buat 3 caption untuk proyek Peluncuran Sambal Roa\"." },
];

const GROUPS: { name: string; tools: [string, string][] }[] = [
  {
    name: "Akun & proyek",
    tools: [
      ["jorgtech_whoami", "Melihat akun yang sedang tersambung"],
      ["jorgtech_projects", "Daftar proyek beserta progresnya"],
      ["jorgtech_project_open", "Memilih proyek aktif untuk sesi ini"],
      ["jorgtech_credits", "Melihat saldo kredit"],
    ],
  },
  {
    name: "Tim AI",
    tools: [
      ["jorgtech_team_list", "Daftar anggota tim AI dan keahliannya"],
      ["jorgtech_team_hire", "Merekrut anggota tim ke proyek aktif"],
      ["jorgtech_team_ask", "Memberi tugas ke satu anggota tim"],
    ],
  },
  {
    name: "Tugas",
    tools: [
      ["jorgtech_task_add", "Menambah tugas ke papan proyek"],
      ["jorgtech_task_move", "Memindahkan tugas antar kolom"],
      ["jorgtech_task_list", "Melihat tugas per status"],
    ],
  },
  {
    name: "Studio",
    tools: [
      ["jorgtech_image", "Membuat gambar dari prompt"],
      ["jorgtech_video", "Membuat klip video pendek"],
      ["jorgtech_campaign", "Menyusun rencana kampanye dari brief"],
      ["jorgtech_storyboard", "Menyusun storyboard 6 shot"],
    ],
  },
  {
    name: "Berkas & artefak",
    tools: [
      ["jorgtech_files", "Melihat dan mencari berkas proyek"],
      ["jorgtech_file_save", "Menyimpan teks atau kode sebagai berkas"],
      ["jorgtech_page_publish", "Menerbitkan halaman HTML sebagai artefak"],
    ],
  },
  {
    name: "Konektor",
    tools: [
      ["jorgtech_app_find", "Mencari aksi di aplikasi yang tersambung"],
      ["jorgtech_app_run", "Menjalankan satu aksi, misalnya mengirim draf email"],
    ],
  },
];

export function McpGuide() {
  const [open, setOpen] = useState<string | null>(GROUPS[0].name);
  const total = GROUPS.reduce((s, g) => s + g.tools.length, 0);
  return (
    <div className="mt-10 grid gap-6 lg:grid-cols-2">
      <section>
        <h3 className="text-[18px] text-white">Sambungkan ke Claude Desktop</h3>
        <ol className="mt-4 space-y-3">
          {STEPS.map((s, i) => (
            <li key={s.t} className="flex gap-4 rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4">
              <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[linear-gradient(135deg,#ff8a1f,#3b6dff)] text-[13px] font-semibold">
                {i + 1}
              </span>
              <div>
                <div className="text-[14.5px] text-white">{s.t}</div>
                <div className="mt-0.5 text-[13px] leading-relaxed text-muted">{s.d}</div>
              </div>
            </li>
          ))}
        </ol>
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
      </section>
    </div>
  );
}
