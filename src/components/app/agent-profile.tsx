"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Check, FolderKanban, Plus, Sparkles } from "lucide-react";
import { getAgent } from "@/lib/data";
import { useProjects } from "@/lib/use-projects";

/** Panel profil di samping chat: siapa agen ini, keahliannya, dan rekrut ke proyek. */
export function AgentProfile({ agentId, onPickStarter }: { agentId: string; onPickStarter: (text: string) => void }) {
  const agent = getAgent(agentId)!;
  const { projects, update } = useProjects();
  const [target, setTarget] = useState("");
  const [done, setDone] = useState<string | null>(null);
  const inProjects = projects.filter((p) => p.hired.includes(agentId));
  const options = projects.filter((p) => !p.hired.includes(agentId));
  const selected = target || options[0]?.id || "";

  return (
    <aside className="hidden w-[320px] shrink-0 overflow-y-auto border-l border-white/[0.06] bg-[#05070b] xl:block">
      <div className="relative aspect-[4/3]">
        {agent.avatar && <Image src={agent.avatar} alt={`Potret ${agent.name}`} fill sizes="320px" className="object-cover" />}
        <div className="absolute inset-0 bg-gradient-to-t from-[#05070b] via-transparent to-transparent" />
      </div>
      <div className="-mt-10 px-5 pb-6">
        <div className="relative text-[22px] text-white">{agent.name}</div>
        <div className="text-[13.5px] text-soft">{agent.role}</div>
        <div className="mt-2 flex flex-wrap gap-1.5 text-[11.5px]">
          <span className="rounded-md bg-white/[0.06] px-2 py-0.5 text-soft">{agent.category}</span>
          <span className="rounded-md bg-white/[0.06] px-2 py-0.5 text-soft">Model {agent.model}</span>
          <span className="flex items-center gap-1 rounded-md bg-emerald-400/15 px-2 py-0.5 text-emerald-300">
            <span className="size-1.5 rounded-full bg-emerald-400" /> Siap kerja
          </span>
        </div>
        <p className="mt-4 text-[13.5px] leading-relaxed text-muted">{agent.description}</p>

        <div className="mt-5 text-[12px] uppercase tracking-[0.08em] text-muted">Keahlian</div>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {agent.skills.map((s) => (
            <span key={s} className="rounded-md border border-white/[0.08] px-2 py-1 text-[12px] text-soft">
              {s}
            </span>
          ))}
        </div>

        <div className="mt-5 text-[12px] uppercase tracking-[0.08em] text-muted">Coba minta</div>
        <div className="mt-2 space-y-1.5">
          {agent.starters.map((s) => (
            <button
              key={s}
              onClick={() => onPickStarter(s)}
              className="flex w-full items-start gap-2 rounded-lg px-2 py-1.5 text-left text-[13px] text-soft hover:bg-white/[0.05] hover:text-white"
            >
              <Sparkles className="mt-0.5 size-3.5 shrink-0 text-amber" /> {s}
            </button>
          ))}
        </div>

        <div className="mt-6 rounded-2xl border border-white/[0.08] bg-white/[0.02] p-4">
          <div className="flex items-center gap-2 text-[14px] text-white">
            <FolderKanban className="size-4" /> Rekrut ke proyek
          </div>
          {projects.length === 0 ? (
            <Link href="/app/proyek" className="btn-light btn-sm mt-3 w-full">
              Buat proyek dulu
            </Link>
          ) : options.length === 0 ? (
            <p className="mt-2 text-[12.5px] text-muted">Sudah ada di semua proyekmu.</p>
          ) : (
            <div className="mt-3 flex gap-2">
              <select value={selected} onChange={(e) => setTarget(e.target.value)} className="input !h-9 flex-1 !text-[13px]" aria-label="Pilih proyek">
                {options.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
              <button
                onClick={() => {
                  if (!selected) return;
                  update(selected, (p) => ({ ...p, hired: [...p.hired, agentId] }));
                  setDone(projects.find((p) => p.id === selected)?.name ?? null);
                  setTarget("");
                }}
                className="btn-light btn-sm !h-9"
              >
                <Plus className="size-3.5" /> Rekrut
              </button>
            </div>
          )}
          {done && (
            <p className="mt-2 flex items-center gap-1.5 text-[12.5px] text-emerald-300">
              <Check className="size-3.5" /> Masuk ke {done}
            </p>
          )}
          {inProjects.length > 0 && (
            <div className="mt-3 border-t border-white/[0.06] pt-3">
              <div className="text-[11.5px] text-muted">Sudah bekerja di</div>
              <ul className="mt-1.5 space-y-1">
                {inProjects.map((p) => (
                  <li key={p.id}>
                    <Link href={`/app/proyek/${p.id}`} className="flex items-center gap-2 text-[13px] text-soft hover:text-white">
                      <span className="size-3 rounded" style={{ background: p.color }} /> {p.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}
