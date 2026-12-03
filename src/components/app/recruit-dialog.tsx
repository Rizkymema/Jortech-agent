"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { Check, Copy, Download, PlugZap, X } from "lucide-react";
import { AgentAvatar } from "@/components/ui/agent-avatar";
import { mcpPromptCommand, skillName } from "@/lib/agent-export";
import type { Agent } from "@/lib/data";
import { KEYS, NO_STRINGS, usePersistentState } from "@/lib/store";
import { cn } from "@/lib/utils";

const noopSubscribe = () => () => {};
const useOrigin = () => useSyncExternalStore(noopSubscribe, () => window.location.origin, () => "");

/** Daftar agen yang sudah direkrut + fungsi menandai/melepas. */
export function useRecruited() {
  const [ids, setIds] = usePersistentState<string[]>(KEYS.recruited, NO_STRINGS);
  return {
    ids,
    has: (id: string) => ids.includes(id),
    add: (id: string) => setIds((prev) => (prev.includes(id) ? prev : [...prev, id])),
    remove: (id: string) => setIds((prev) => prev.filter((x) => x !== id)),
  };
}

type Tab = "code" | "desktop" | "other";

/**
 * Rekrut = pasang agen sebagai skill di Claude/AI lain. Skill-nya hanya pemanggil: Claude memanggil
 * tool MCP jorgtech_ask_agent, jadi agen tetap berjalan di server Jorgtech.
 */
export function RecruitDialog({ agent, open, onClose }: { agent: Agent; open: boolean; onClose: () => void }) {
  const origin = useOrigin();
  const recruited = useRecruited();
  const [tab, setTab] = useState<Tab>("code");

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const name = skillName(agent);
  const skillUrl = `${origin}/api/agents/${agent.id}/skill`;
  const mcp = `${origin}/api/mcp`;
  const mark = () => recruited.add(agent.id);
  const isRecruited = recruited.has(agent.id);

  // Portal ke body: posisi `fixed` di dalam elemen beranimasi transform akan terkunci ke elemen itu, bukan ke layar.
  return createPortal(
    <div className="fixed inset-0 z-[100] grid place-items-center p-4" role="dialog" aria-modal="true" aria-label={`Rekrut ${agent.name}`}>
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <div className="relative max-h-[90dvh] w-full max-w-2xl animate-fade-up overflow-y-auto rounded-3xl border border-white/10 bg-[#0a0d13] shadow-2xl">
        <div className="flex items-start gap-4 border-b border-white/[0.06] p-5 md:p-6">
          <AgentAvatar name={agent.name} colors={agent.colors} src={agent.avatar} size="md" />
          <div className="min-w-0 flex-1">
            <div className="text-[18px] text-white">Rekrut {agent.name}</div>
            <p className="mt-0.5 text-[13px] leading-relaxed text-muted">
              Pasang {agent.name} sebagai skill di Claude atau AI lain. Brief dan skill agen diambil dari server Jorgtech lewat MCP,
              lalu AI-mu yang mengerjakan: kredit Jorgtech tidak terpakai.
            </p>
          </div>
          <button onClick={onClose} className="grid size-8 shrink-0 place-items-center rounded-lg text-muted hover:bg-white/5 hover:text-white" aria-label="Tutup">
            <X className="size-4" />
          </button>
        </div>

        <div className="p-5 md:p-6">
          <div role="tablist" className="flex gap-1 rounded-xl border border-white/10 bg-white/[0.03] p-1">
            {(
              [
                ["code", "Claude Code"],
                ["desktop", "Claude Desktop & web"],
                ["other", "AI lain"],
              ] as [Tab, string][]
            ).map(([id, label]) => (
              <button
                key={id}
                role="tab"
                aria-selected={tab === id}
                onClick={() => setTab(id)}
                className={cn("flex-1 rounded-lg px-3 py-2 text-[13px] transition", tab === id ? "bg-white text-black" : "text-soft hover:text-white")}
              >
                {label}
              </button>
            ))}
          </div>

          {tab === "code" && (
            <ol className="mt-5 space-y-5">
              <Step n={1} title="Sambungkan server MCP Jorgtech (sekali saja)">
                <CopyBlock
                  label="Terminal"
                  code={`claude mcp add --transport http jorgtech ${mcp} --header "Authorization: Bearer <MCP_API_KEY>"`}
                />
              </Step>
              <Step n={2} title={`Pasang skill ${name}`}>
                <CopyBlock
                  label="PowerShell (Windows)"
                  onCopy={mark}
                  code={`$d="$HOME\\.claude\\skills\\${name}"; New-Item -ItemType Directory -Force $d | Out-Null; Invoke-WebRequest "${skillUrl}" -OutFile "$d\\SKILL.md"`}
                />
                <CopyBlock
                  label="macOS / Linux"
                  onCopy={mark}
                  code={`mkdir -p ~/.claude/skills/${name} && curl -fsSL "${skillUrl}" -o ~/.claude/skills/${name}/SKILL.md`}
                />
              </Step>
              <Step n={3} title="Panggil agennya">
                <p className="text-[13px] leading-relaxed text-muted">
                  Ketik <Code>/{name}</Code> diikuti tugasnya, atau sebut saja &quot;minta {agent.name} …&quot;. Tanpa memasang skill pun bisa:
                  pakai prompt MCP <Code>{mcpPromptCommand(agent)}</Code>.
                </p>
              </Step>
            </ol>
          )}

          {tab === "desktop" && (
            <ol className="mt-5 space-y-5">
              <Step n={1} title="Sambungkan server MCP Jorgtech (sekali saja)">
                <p className="text-[13px] leading-relaxed text-muted">
                  Ikuti panduan Claude Desktop di halaman{" "}
                  <Link href="/app/integrasi" className="text-sky hover:underline">
                    Integrasi
                  </Link>{" "}
                  (lewat mcp-remote dengan kunci MCP_API_KEY).
                </p>
              </Step>
              <Step n={2} title="Unggah skill">
                <a href={`${skillUrl}?format=zip`} onClick={mark} className="btn-light btn-sm">
                  <Download className="size-4" /> Unduh {name}.zip
                </a>
                <p className="mt-2 text-[13px] leading-relaxed text-muted">
                  Di Claude buka Settings → Capabilities → Skills → Upload skill, pilih file ZIP tadi, lalu aktifkan.
                </p>
              </Step>
              <Step n={3} title="Panggil agennya">
                <p className="text-[13px] leading-relaxed text-muted">
                  Di chat, tulis misalnya &quot;Minta {agent.name}: {agent.starters[0].toLowerCase()}&quot;. Claude memakai skill ini dan
                  meneruskan tugas ke {agent.name} lewat MCP.
                </p>
              </Step>
            </ol>
          )}

          {tab === "other" && (
            <ol className="mt-5 space-y-5">
              <Step n={1} title="Sambungkan server MCP Jorgtech">
                <p className="text-[13px] leading-relaxed text-muted">
                  Cursor, Windsurf, VS Code, ChatGPT (mode developer), dan klien MCP lain: tambahkan server dengan URL dan header berikut. Contoh
                  konfigurasi lengkap ada di{" "}
                  <Link href="/app/integrasi" className="text-sky hover:underline">
                    Integrasi
                  </Link>
                  .
                </p>
                <CopyBlock label="URL" code={mcp} />
                <CopyBlock label="Header" code="Authorization: Bearer <MCP_API_KEY>" />
              </Step>
              <Step n={2} title="Panggil agennya">
                <CopyBlock
                  label="Kalimat pemanggil"
                  onCopy={mark}
                  code={`Pakai tool jorgtech_ask_agent dengan agent "${agent.id}" untuk: <tugasmu>`}
                />
                <p className="mt-2 text-[13px] leading-relaxed text-muted">
                  Bisa disimpan sebagai instruksi tetap (rules/custom instructions) supaya AI itu otomatis memanggil {agent.name}.
                </p>
              </Step>
            </ol>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-white/[0.06] px-5 py-4 md:px-6">
          {isRecruited ? (
            <span className="flex items-center gap-1.5 text-[13px] text-emerald-300">
              <Check className="size-4" /> {agent.name} sudah direkrut
              <button onClick={() => recruited.remove(agent.id)} className="ml-2 text-[12px] text-muted hover:text-white hover:underline">
                Lepas
              </button>
            </span>
          ) : (
            <button onClick={mark} className="text-[13px] text-sky hover:underline">
              Tandai sudah direkrut
            </button>
          )}
          <Link href="/app/integrasi" className="flex items-center gap-1.5 text-[13px] text-muted hover:text-white">
            <PlugZap className="size-4" /> Status MCP
          </Link>
        </div>
      </div>
    </div>,
    document.body,
  );
}

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <li className="flex gap-3.5">
      <span className="grid size-7 shrink-0 place-items-center rounded-full bg-[linear-gradient(135deg,#ff8a1f,#3b6dff)] text-[12.5px] font-semibold">
        {n}
      </span>
      <div className="min-w-0 flex-1">
        <div className="mb-2 text-[14px] text-white">{title}</div>
        <div className="space-y-2">{children}</div>
      </div>
    </li>
  );
}

function Code({ children }: { children: React.ReactNode }) {
  return <code className="rounded bg-white/[0.06] px-1.5 py-0.5 font-mono text-[12px] text-sky">{children}</code>;
}

function CopyBlock({ label, code, onCopy }: { label: string; code: string; onCopy?: () => void }) {
  const [done, setDone] = useState(false);
  return (
    <div>
      <div className="mb-1 text-[11.5px] text-muted">{label}</div>
      <div className="flex items-start gap-2 rounded-xl border border-white/10 bg-black/50 px-3 py-2.5">
        <code className="min-w-0 flex-1 break-all font-mono text-[12px] leading-relaxed text-soft">{code}</code>
        <button
          onClick={() => {
            void navigator.clipboard?.writeText(code).then(() => {
              setDone(true);
              onCopy?.();
              window.setTimeout(() => setDone(false), 1400);
            });
          }}
          className="grid size-7 shrink-0 place-items-center rounded-md text-muted hover:bg-white/10 hover:text-white"
          aria-label={`Salin ${label}`}
        >
          {done ? <Check className="size-3.5 text-emerald-300" /> : <Copy className="size-3.5" />}
        </button>
      </div>
    </div>
  );
}
